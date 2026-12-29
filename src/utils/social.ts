export type SocialPlatform =
  | 'Instagram'
  | 'Snapchat'
  | 'WhatsApp'
  | 'LinkedIn'
  | 'X'
  | 'YouTube'
  | 'Facebook'
  | 'Telegram'
  | 'TikTok'
  | 'GitHub'
  | 'Other';

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  'Instagram',
  'Snapchat',
  'WhatsApp',
  'LinkedIn',
  'X',
  'YouTube',
  'Facebook',
  'Telegram',
  'TikTok',
  'GitHub',
  'Other',
];

export interface SocialEntry {
  id: string;
  platform: SocialPlatform;
  customPlatform: string;
  handle: string;
}

export function getSocialLabel(entry: SocialEntry): string {
  if (entry.platform === 'Other') {
    return entry.customPlatform.trim() || 'Social Media';
  }
  return entry.platform;
}

export function getSafeSocialHref(entry: SocialEntry): string | null {
  const raw = entry.handle.trim();
  if (!raw) {
    return null;
  }

  // If user pasted a full URL, only allow http/https schemes
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:'
        ? parsed.toString()
        : null;
    } catch {
      return null;
    }
  }

  // Reject other explicit schemes (e.g., javascript:, data:)
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    return null;
  }

  const clean = raw.replace(/^@+/, '').trim();
  if (!clean) {
    return null;
  }

  switch (entry.platform) {
    case 'Instagram':
      return `https://instagram.com/${encodeURIComponent(clean)}`;
    case 'Snapchat':
      return `https://www.snapchat.com/add/${encodeURIComponent(clean)}`;
    case 'WhatsApp': {
      const digits = clean.replace(/[^\d]/g, '');
      return digits ? `https://wa.me/${digits}` : null;
    }
    case 'LinkedIn':
      return `https://www.linkedin.com/in/${encodeURIComponent(clean)}`;
    case 'X':
      return `https://x.com/${encodeURIComponent(clean)}`;
    case 'YouTube':
      return `https://www.youtube.com/@${encodeURIComponent(clean)}`;
    case 'Facebook':
      return `https://www.facebook.com/${encodeURIComponent(clean)}`;
    case 'Telegram':
      return `https://t.me/${encodeURIComponent(clean)}`;
    case 'TikTok':
      return `https://www.tiktok.com/@${encodeURIComponent(clean)}`;
    case 'GitHub':
      return `https://github.com/${encodeURIComponent(clean)}`;
    default:
      return null;
  }
}
