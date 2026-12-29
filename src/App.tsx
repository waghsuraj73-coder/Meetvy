/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {FormEvent, useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Maximize2,
  Pencil,
  Plus,
  ScanLine,
  Share2,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {DotRevealOverlay} from './components/DotRevealOverlay';
import {InfoAndFaqSection} from './components/InfoAndFaqSection';
import {LogoMark} from './components/LogoMark';
import {ProfileQRCode} from './components/ProfileQRCode';
import {QRScannerModal} from './components/QRScannerModal';
import {usePWAInstall} from './hooks/usePWAInstall';
import {enterFullScreen, isFullScreenActive} from './utils/fullscreen';
import {
  CustomField,
  DEFAULT_SOCIAL,
  EMPTY_FIELDS,
  ProfileFields,
  SharedProfileData,
  buildProfileShareUrl,
  decodeProfileFromHash,
  loadLocalProfile,
  saveLocalProfile,
} from './utils/profileStorage';
import {
  SOCIAL_PLATFORMS,
  SocialEntry,
  SocialPlatform,
  getSafeSocialHref,
  getSocialLabel,
} from './utils/social';

interface FieldConfig {
  id: keyof ProfileFields;
  label: string;
  type: 'text' | 'tel';
  inputMode?: 'text' | 'numeric' | 'tel';
  autoComplete?: string;
}

interface SummaryEntry {
  id: string;
  label: string;
  value: string;
  href?: string | null;
}

const FIELD_LIST: FieldConfig[] = [
  {
    id: 'name',
    label: 'Name',
    type: 'text',
    autoComplete: 'name',
  },
  {
    id: 'age',
    label: 'Age',
    type: 'text',
    inputMode: 'numeric',
  },
  {
    id: 'language',
    label: 'Language',
    type: 'text',
  },
  {
    id: 'hometown',
    label: 'Hometown / Place',
    type: 'text',
  },
  {
    id: 'workStudy',
    label: 'Work / Study',
    type: 'text',
  },
  {
    id: 'hobbies',
    label: 'Hobbies / Interest',
    type: 'text',
  },
  {
    id: 'contact',
    label: 'Contact',
    type: 'tel',
    inputMode: 'tel',
    autoComplete: 'tel',
  },
];

function createSocialEntry(platform: SocialPlatform = 'Instagram'): SocialEntry {
  return {
    id: `social-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    platform,
    customPlatform: '',
    handle: '',
  };
}

function buildEntries(data: SharedProfileData): SummaryEntry[] {
  const baseEntries: SummaryEntry[] = FIELD_LIST.map((field) => ({
    id: field.id,
    label: field.label,
    value: data.fields[field.id].trim(),
  })).filter((entry) => entry.value.length > 0);

  const filledSocials: SummaryEntry[] = data.socialEntries
    .filter((entry) => entry.handle.trim().length > 0)
    .map((entry) => ({
      id: entry.id,
      label: getSocialLabel(entry),
      value: entry.handle.trim(),
      href: getSafeSocialHref(entry),
    }));

  const extraEntries: SummaryEntry[] = data.customFields
    .map((item) => ({
      id: item.id,
      label: item.heading.trim() || 'Note',
      value: item.value.trim(),
    }))
    .filter((entry) => entry.value.length > 0);

  return [...baseEntries, ...filledSocials, ...extraEntries];
}

export default function App() {
  const initialShared = useMemo(
    () =>
      typeof window !== 'undefined'
        ? decodeProfileFromHash(window.location.hash)
        : null,
    []
  );
  const initialLocal = useMemo(() => loadLocalProfile(), []);

  const [sharedProfile, setSharedProfile] = useState<SharedProfileData | null>(
    initialShared
  );
  const [fields, setFields] = useState<ProfileFields>(
    initialLocal?.fields ?? EMPTY_FIELDS
  );
  const [socialEntries, setSocialEntries] = useState<SocialEntry[]>(
    initialLocal?.socialEntries ?? DEFAULT_SOCIAL
  );
  const [customFields, setCustomFields] = useState<CustomField[]>(
    initialLocal?.customFields ?? []
  );
  const [createdView, setCreatedView] = useState<boolean>(
    initialLocal?.createdView ?? false
  );
  const [showCreateAnim, setShowCreateAnim] = useState(false);
  const [emptyNotice, setEmptyNotice] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const latestHeadingRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const pendingFocusIdRef = useRef<string | null>(null);

  // Persist user's profile and created state locally whenever changed
  useEffect(() => {
    saveLocalProfile({fields, socialEntries, customFields, createdView});
  }, [fields, socialEntries, customFields, createdView]);

  // Listen for hash changes if user opens another QR link in the same tab
  useEffect(() => {
    const handleHashChange = () => {
      setSharedProfile(decodeProfileFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const syncFullScreen = () => {
      setFullScreen(isFullScreenActive());
    };

    const handleAnyButtonClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('button')) {
        enterFullScreen();
      }
    };

    document.addEventListener('fullscreenchange', syncFullScreen);
    document.addEventListener('webkitfullscreenchange', syncFullScreen);
    document.addEventListener('click', handleAnyButtonClick, true);
    syncFullScreen();

    return () => {
      document.removeEventListener('fullscreenchange', syncFullScreen);
      document.removeEventListener('webkitfullscreenchange', syncFullScreen);
      document.removeEventListener('click', handleAnyButtonClick, true);
    };
  }, []);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (pendingFocusIdRef.current && latestHeadingRef.current) {
      latestHeadingRef.current.focus();
      pendingFocusIdRef.current = null;
    }
  }, [customFields]);

  const activeProfileData: SharedProfileData = sharedProfile ?? {
    fields,
    socialEntries,
    customFields,
  };
  const filledEntries = buildEntries(activeProfileData);
  const shareUrl = useMemo(
    () =>
      filledEntries.length > 0
        ? buildProfileShareUrl(activeProfileData)
        : window.location.origin + window.location.pathname,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sharedProfile, fields, socialEntries, customFields]
  );

  const handleChange = (id: keyof ProfileFields, value: string) => {
    setFields((prev) => ({...prev, [id]: value}));
    if (emptyNotice && value.trim()) {
      setEmptyNotice(false);
    }
  };

  const handleSocialChange = <K extends keyof SocialEntry>(
    id: string,
    key: K,
    value: SocialEntry[K]
  ) => {
    setSocialEntries((prev) =>
      prev.map((entry) => (entry.id === id ? {...entry, [key]: value} : entry))
    );
    if (emptyNotice && key === 'handle' && String(value).trim()) {
      setEmptyNotice(false);
    }
  };

  const handleAddSocial = () => {
    const used = new Set(socialEntries.map((item) => item.platform));
    const nextPlatform =
      SOCIAL_PLATFORMS.find((platform) => !used.has(platform)) ?? 'Other';
    setSocialEntries((prev) => [...prev, createSocialEntry(nextPlatform)]);
  };

  const handleRemoveSocial = (id: string) => {
    setSocialEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddCustomField = () => {
    const newId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    pendingFocusIdRef.current = newId;
    setCustomFields((prev) => [...prev, {id: newId, heading: '', value: ''}]);
    setEmptyNotice(false);
  };

  const handleCustomFieldChange = (
    id: string,
    key: 'heading' | 'value',
    next: string
  ) => {
    setCustomFields((prev) =>
      prev.map((item) => (item.id === id ? {...item, [key]: next} : item))
    );
    if (emptyNotice && next.trim()) {
      setEmptyNotice(false);
    }
  };

  const handleRemoveCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    enterFullScreen();

    const entries = buildEntries({fields, socialEntries, customFields});
    if (entries.length === 0) {
      setEmptyNotice(true);
      nameInputRef.current?.focus();
      return;
    }

    setEmptyNotice(false);
    setShowCreateAnim(true);
  };

  const handleRevealComplete = () => {
    setShowCreateAnim(false);
    setCreatedView(true);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleMakeOwnProfile = () => {
    setSharedProfile(null);
    setCreatedView(false);
    setEmptyNotice(false);
    if (window.location.hash) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`
      );
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleScanProfile = (profile: SharedProfileData) => {
    setScannerOpen(false);
    setSharedProfile(profile);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleShare = async () => {
    const url = shareUrl;
    const shareText =
      filledEntries.length > 0
        ? filledEntries
            .map((entry) => `${entry.label}: ${entry.value}`)
            .join('\n')
        : 'Check out Meetvy – Free QR code profile card';

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Meetvy',
          text: shareText,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(
        filledEntries.length > 0 ? `${shareText}\n\n${url}` : url
      );
      setCopied(true);
    } catch {
      const temp = document.createElement('textarea');
      temp.value =
        filledEntries.length > 0 ? `${shareText}\n\n${url}` : url;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
        setCopied(true);
      } catch {
        // Clipboard unavailable
      }
      document.body.removeChild(temp);
    }
  };

  const handleAddToHomeScreen = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowInstallGuide(true);
  };

  const showingProfile = Boolean(sharedProfile) || createdView;

  return (
    <main className="page-canvas w-full flex flex-col items-start justify-start sm:px-8">
      <header className="w-full flex justify-between items-center gap-3">
        <div className="inline-flex items-center gap-2.5 shrink-0">
          <LogoMark />
          <h1 className="scan-get-wordmark select-none whitespace-nowrap">
            Meetvy
          </h1>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            aria-label="Scan QR code"
            title="Scan"
            className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] px-2 rounded-full text-purple-500 hover:text-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 transition-colors whitespace-nowrap shrink-0"
          >
            <ScanLine className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline text-sm font-medium">
              Scan
            </span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={copied ? 'Link copied' : 'Share'}
            title={copied ? 'Copied' : 'Share'}
            className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] px-2.5 rounded-full text-purple-500 hover:text-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
            ) : (
              <Share2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline text-sm font-medium">
              {copied ? 'Copied' : 'Share'}
            </span>
          </button>

          {!isInstalled && (
            <button
              type="button"
              onClick={handleAddToHomeScreen}
              aria-label="Install app"
              title="Install"
              className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] px-2.5 rounded-full text-purple-500 hover:text-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline text-sm font-medium">
                Install
              </span>
            </button>
          )}

          {!fullScreen && (
            <button
              type="button"
              onClick={enterFullScreen}
              aria-label="Enter full screen"
              title="Full screen"
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full text-purple-500 hover:text-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 transition-colors shrink-0"
            >
              <Maximize2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <section className="w-full max-w-md mt-12 sm:mt-14">
        {showingProfile ? (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-purple-100">
              <h2 className="scan-get-label text-base font-semibold tracking-tight">
                {sharedProfile ? 'Shared Profile' : 'Profile'}
              </h2>
              {!sharedProfile && (
                <button
                  type="button"
                  onClick={() => setCreatedView(false)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-600 hover:text-orange-500 min-h-[40px] px-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Edit
                </button>
              )}
            </div>

            <dl className="flex flex-col gap-5 select-text">
              {filledEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-1 pb-2.5 border-b border-orange-100"
                >
                  <dt className="scan-get-label text-xs font-semibold tracking-tight">
                    {entry.label}
                  </dt>
                  <dd className="text-[17px] font-medium text-orange-600 break-words">
                    {entry.href ? (
                      <a
                        href={entry.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-orange-600 hover:text-purple-600 transition-colors break-all"
                      >
                        <span>{entry.value}</span>
                        <ExternalLink
                          className="w-4 h-4 text-purple-400 shrink-0"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      entry.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>

            <ProfileQRCode value={shareUrl} />

            {sharedProfile && (
              <button
                type="button"
                onClick={handleMakeOwnProfile}
                className="scan-get-btn-primary mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
              >
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                Make your profile
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleCreate} className="flex flex-col gap-6">
            {FIELD_LIST.map((field) => {
              const value = fields[field.id];
              return (
                <div key={field.id} className="flex flex-col gap-1">
                  <label
                    htmlFor={`field-${field.id}`}
                    className="scan-get-label text-sm font-semibold tracking-tight select-none"
                  >
                    {field.label}
                  </label>
                  <div className="scan-get-line">
                    <input
                      ref={field.id === 'name' ? nameInputRef : undefined}
                      id={`field-${field.id}`}
                      type={field.type}
                      inputMode={field.inputMode}
                      autoComplete={field.autoComplete}
                      value={value}
                      onChange={(event) =>
                        handleChange(field.id, event.target.value)
                      }
                      className="scan-get-input w-full text-[16px] font-medium focus:outline-none"
                    />
                    {value && (
                      <button
                        type="button"
                        onClick={() => handleChange(field.id, '')}
                        aria-label={`Clear ${field.label}`}
                        className="p-1 rounded-full text-purple-300 hover:text-purple-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="scan-get-label text-sm font-semibold tracking-tight select-none">
                  Social Media
                </span>
                <button
                  type="button"
                  onClick={handleAddSocial}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-purple-500 hover:text-orange-500 transition-colors whitespace-nowrap shrink-0 py-1 px-1"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Add platform
                </button>
              </div>

              {socialEntries.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-2">
                  <div className="scan-get-line">
                    <div className="relative inline-flex items-center shrink-0 pr-2 border-r border-purple-200/70">
                      <select
                        value={entry.platform}
                        onChange={(event) =>
                          handleSocialChange(
                            entry.id,
                            'platform',
                            event.target.value as SocialPlatform
                          )
                        }
                        aria-label="Social media platform"
                        className="appearance-none bg-transparent pr-5 py-0.5 text-[15px] font-semibold text-purple-600 focus:outline-none cursor-pointer"
                      >
                        {SOCIAL_PLATFORMS.map((platform) => (
                          <option key={platform} value={platform}>
                            {platform}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="w-4 h-4 text-purple-400 pointer-events-none absolute right-1.5"
                        aria-hidden="true"
                      />
                    </div>

                    <input
                      id={`social-${entry.id}`}
                      type="text"
                      value={entry.handle}
                      onChange={(event) =>
                        handleSocialChange(
                          entry.id,
                          'handle',
                          event.target.value
                        )
                      }
                      aria-label={`${getSocialLabel(entry)} handle or link`}
                      className="scan-get-input w-full text-[16px] font-medium pl-2 focus:outline-none"
                    />

                    {entry.handle && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSocialChange(entry.id, 'handle', '')
                        }
                        aria-label={`Clear ${getSocialLabel(entry)}`}
                        className="p-1 rounded-full text-purple-300 hover:text-purple-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}

                    {socialEntries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSocial(entry.id)}
                        aria-label={`Remove ${getSocialLabel(entry)}`}
                        className="p-1 rounded-full text-purple-300 hover:text-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {entry.platform === 'Other' && (
                    <div className="scan-get-line">
                      <input
                        type="text"
                        value={entry.customPlatform}
                        onChange={(event) =>
                          handleSocialChange(
                            entry.id,
                            'customPlatform',
                            event.target.value
                          )
                        }
                        placeholder="Platform name"
                        aria-label="Custom platform name"
                        className="scan-get-input w-full text-[15px] font-medium placeholder:text-purple-300 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {customFields.map((item, index) => (
              <div key={item.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative grid flex-1 min-w-0 items-center">
                    <span
                      aria-hidden="true"
                      className={`scan-get-heading-mirror col-start-1 row-start-1 text-sm font-semibold tracking-tight leading-5 pointer-events-none select-none ${
                        item.heading ? 'opacity-100' : 'opacity-45'
                      }`}
                    >
                      {item.heading || 'Add heading'}
                    </span>
                    <input
                      ref={
                        index === customFields.length - 1
                          ? latestHeadingRef
                          : undefined
                      }
                      type="text"
                      value={item.heading}
                      onChange={(event) =>
                        handleCustomFieldChange(
                          item.id,
                          'heading',
                          event.target.value
                        )
                      }
                      aria-label="Custom field heading"
                      className="scan-get-heading-input col-start-1 row-start-1 w-full text-sm font-semibold tracking-tight leading-5 p-0 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomField(item.id)}
                    aria-label="Remove custom field"
                    className="p-1 rounded-full text-purple-300 hover:text-orange-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="scan-get-line">
                  <input
                    type="text"
                    value={item.value}
                    onChange={(event) =>
                      handleCustomFieldChange(
                        item.id,
                        'value',
                        event.target.value
                      )
                    }
                    aria-label={item.heading || 'Custom field value'}
                    className="scan-get-input w-full text-[16px] font-medium focus:outline-none"
                  />
                  {item.value && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCustomFieldChange(item.id, 'value', '')
                      }
                      aria-label="Clear custom field"
                      className="p-1 rounded-full text-purple-300 hover:text-purple-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-1">
              <button
                type="button"
                onClick={handleAddCustomField}
                className="scan-get-add-btn min-h-[44px] py-2 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 rounded-lg"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                Add new field
              </button>
            </div>

            {emptyNotice && (
              <p className="text-sm font-medium text-orange-600">
                Add at least one detail before creating.
              </p>
            )}

            <button
              type="submit"
              className="scan-get-btn-primary mt-4 w-full rounded-xl px-5 py-3 text-[15px] font-semibold min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
            >
              Create
            </button>
          </form>
        )}
      </section>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 px-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowInstallGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="install-guide-title"
                className="scan-get-label text-lg font-semibold tracking-tight"
              >
                Add to Home Screen
              </h2>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Close instructions"
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
                <li>1. Tap the Share button in Safari.</li>
                <li>2. Scroll down and tap Add to Home Screen.</li>
                <li>3. Tap Add to launch Meetvy full screen.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
                <li>1. Open your browser menu.</li>
                <li>2. Tap Install app or Add to Home screen.</li>
                <li>3. Confirm to launch Meetvy full screen.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="scan-get-btn-primary mt-6 w-full rounded-xl px-5 py-2.5 text-sm font-semibold min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showCreateAnim && (
        <DotRevealOverlay onComplete={handleRevealComplete} />
      )}

      {scannerOpen && (
        <QRScannerModal
          onClose={() => setScannerOpen(false)}
          onScanProfile={handleScanProfile}
        />
      )}

      {!sharedProfile && <InfoAndFaqSection />}

      <footer className="w-full max-w-md mt-12 pt-4 text-xs text-slate-400">
        Meetvy · Free QR code profile card &amp; instant social share
      </footer>
    </main>
  );
}
