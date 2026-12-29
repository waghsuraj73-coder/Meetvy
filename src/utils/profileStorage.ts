import {SocialEntry, SocialPlatform, SOCIAL_PLATFORMS} from './social';

export interface ProfileFields {
  name: string;
  age: string;
  language: string;
  hometown: string;
  workStudy: string;
  hobbies: string;
  contact: string;
}

export interface CustomField {
  id: string;
  heading: string;
  value: string;
}

export interface StoredProfile {
  fields: ProfileFields;
  socialEntries: SocialEntry[];
  customFields: CustomField[];
  createdView: boolean;
}

export interface SharedProfileData {
  fields: ProfileFields;
  socialEntries: SocialEntry[];
  customFields: CustomField[];
}

interface CompactPayload {
  f?: Partial<Record<keyof ProfileFields, string>>;
  s?: [string, string, string?][]; // [platform, handle, customPlatform?]
  c?: [string, string][]; // [heading, value]
}

const STORAGE_KEY = 'scan-get-profile-v1';

export const EMPTY_FIELDS: ProfileFields = {
  name: '',
  age: '',
  language: '',
  hometown: '',
  workStudy: '',
  hobbies: '',
  contact: '',
};

export const DEFAULT_SOCIAL: SocialEntry[] = [
  {id: 'social-default', platform: 'Instagram', customPlatform: '', handle: ''},
];

function isValidPlatform(value: unknown): value is SocialPlatform {
  return (
    typeof value === 'string' &&
    (SOCIAL_PLATFORMS as string[]).includes(value)
  );
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): Uint8Array {
  const padded =
    encoded.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function loadLocalProfile(): StoredProfile | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const srcFields =
      parsed.fields && typeof parsed.fields === 'object'
        ? (parsed.fields as Record<string, unknown>)
        : {};
    const fields: ProfileFields = {
      name: asString(srcFields.name),
      age: asString(srcFields.age),
      language: asString(srcFields.language),
      hometown: asString(srcFields.hometown),
      workStudy: asString(srcFields.workStudy),
      hobbies: asString(srcFields.hobbies),
      contact: asString(srcFields.contact),
    };

    const socialEntries: SocialEntry[] = Array.isArray(parsed.socialEntries)
      ? parsed.socialEntries
          .filter((item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === 'object'
          )
          .map((item, idx) => ({
            id: asString(item.id) || `social-restored-${idx}`,
            platform: isValidPlatform(item.platform)
              ? item.platform
              : 'Instagram',
            customPlatform: asString(item.customPlatform),
            handle: asString(item.handle),
          }))
      : DEFAULT_SOCIAL;

    const customFields: CustomField[] = Array.isArray(parsed.customFields)
      ? parsed.customFields
          .filter((item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === 'object'
          )
          .map((item, idx) => ({
            id: asString(item.id) || `custom-restored-${idx}`,
            heading: asString(item.heading),
            value: asString(item.value),
          }))
      : [];

    return {
      fields,
      socialEntries: socialEntries.length > 0 ? socialEntries : DEFAULT_SOCIAL,
      customFields,
      createdView: Boolean(parsed.createdView),
    };
  } catch {
    return null;
  }
}

export function saveLocalProfile(profile: StoredProfile): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or privacy-mode restrictions
  }
}

export function buildProfileShareUrl(data: SharedProfileData): string {
  const payload: CompactPayload = {};
  const compactFields: Partial<Record<keyof ProfileFields, string>> = {};

  (Object.keys(data.fields) as (keyof ProfileFields)[]).forEach((key) => {
    const val = data.fields[key].trim();
    if (val) {
      compactFields[key] = val;
    }
  });
  if (Object.keys(compactFields).length > 0) {
    payload.f = compactFields;
  }

  const compactSocials = data.socialEntries
    .filter((entry) => entry.handle.trim().length > 0)
    .map((entry): [string, string, string?] => {
      if (entry.platform === 'Other' && entry.customPlatform.trim()) {
        return [entry.platform, entry.handle.trim(), entry.customPlatform.trim()];
      }
      return [entry.platform, entry.handle.trim()];
    });
  if (compactSocials.length > 0) {
    payload.s = compactSocials;
  }

  const compactCustom = data.customFields
    .filter((item) => item.value.trim().length > 0)
    .map((item): [string, string] => [item.heading.trim(), item.value.trim()]);
  if (compactCustom.length > 0) {
    payload.c = compactCustom;
  }

  const base = `${window.location.origin}${window.location.pathname}`;
  if (Object.keys(payload).length === 0) {
    return base;
  }

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return `${base}#p=${toBase64Url(bytes)}`;
}

export function decodeProfileFromHash(hash: string): SharedProfileData | null {
  if (!hash || !hash.startsWith('#p=')) {
    return null;
  }
  const encoded = hash.slice(3).trim();
  if (!encoded || encoded.length > 16000) {
    return null;
  }

  try {
    const bytes = fromBase64Url(encoded);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as CompactPayload;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }

    const src = parsed.f && typeof parsed.f === 'object' ? parsed.f : {};
    const fields: ProfileFields = {
      name: asString(src.name),
      age: asString(src.age),
      language: asString(src.language),
      hometown: asString(src.hometown),
      workStudy: asString(src.workStudy),
      hobbies: asString(src.hobbies),
      contact: asString(src.contact),
    };

    const socialEntries: SocialEntry[] = Array.isArray(parsed.s)
      ? parsed.s
          .filter((item): item is [string, string, string?] => Array.isArray(item))
          .map((item, idx) => ({
            id: `shared-social-${idx}`,
            platform: isValidPlatform(item[0]) ? item[0] : 'Other',
            handle: asString(item[1]),
            customPlatform: asString(item[2]),
          }))
          .filter((entry) => entry.handle.trim().length > 0)
      : [];

    const customFields: CustomField[] = Array.isArray(parsed.c)
      ? parsed.c
          .filter((item): item is [string, string] => Array.isArray(item))
          .map((item, idx) => ({
            id: `shared-custom-${idx}`,
            heading: asString(item[0]),
            value: asString(item[1]),
          }))
          .filter((entry) => entry.value.trim().length > 0)
      : [];

    const hasAny =
      Object.values(fields).some((v) => v.trim().length > 0) ||
      socialEntries.length > 0 ||
      customFields.length > 0;

    return hasAny ? {fields, socialEntries, customFields} : null;
  } catch {
    return null;
  }
}
