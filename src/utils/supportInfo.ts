// Single source of truth for support contact info in the mobile app.
//
// Every consumer (HelpSupport screen, TransactionHistory "Report Issue",
// PrivacyTerms contact section) reads through here so no component has
// its own baked-in phone/email/address. Values come from the admin
// Website Configuration through /api/support; we cache the last good
// response in localStorage so low-network / airplane-mode launches keep
// showing the admin's real values instead of stale hardcoded strings.

import { api } from '../services/api';

export const DEFAULT_WHATSAPP_CHANNEL_URL =
  'https://whatsapp.com/channel/0029Vb8iuL2EwEjyycwtNt1a/106';

export interface SupportInfo {
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  whatsappChannelUrl?: string;
  chatwoot?: {
    enabled: boolean;
    baseUrl: string;
    websiteToken: string;
  };
}

const CACHE_KEY = 'edata_cached_support_info';

// Empty struct — used when we have never fetched and have no cache.
// Deliberately blank strings (not fake numbers) so the UI can decide to
// hide/disable buttons rather than mislead the user with a wrong number.
export const EMPTY_SUPPORT: SupportInfo = {
  phone: '',
  email: '',
  address: '',
  whatsapp: '',
  whatsappChannelUrl: DEFAULT_WHATSAPP_CHANNEL_URL,
  chatwoot: {
    enabled: true,
    baseUrl: 'https://chat.edata.com.ng',
    websiteToken: '5b84b0982ffc4c0dbd189236',
  },
};

export function readCachedSupportInfo(): SupportInfo {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return EMPTY_SUPPORT;
    const parsed = JSON.parse(raw);
    return {
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      address: typeof parsed.address === 'string' ? parsed.address : '',
      whatsapp: typeof parsed.whatsapp === 'string' ? parsed.whatsapp : '',
      whatsappChannelUrl:
        typeof parsed.whatsappChannelUrl === 'string' && parsed.whatsappChannelUrl.trim()
          ? parsed.whatsappChannelUrl.trim()
          : DEFAULT_WHATSAPP_CHANNEL_URL,
      chatwoot: parsed.chatwoot && typeof parsed.chatwoot === 'object' ? {
        enabled: parsed.chatwoot.enabled !== false,
        baseUrl: parsed.chatwoot.baseUrl || 'https://chat.edata.com.ng',
        websiteToken: parsed.chatwoot.websiteToken || '5b84b0982ffc4c0dbd189236',
      } : EMPTY_SUPPORT.chatwoot,
    };
  } catch {
    return EMPTY_SUPPORT;
  }
}

function writeCachedSupportInfo(info: SupportInfo) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(info));
  } catch {
    /* storage full / disabled — non-fatal */
  }
}

// Fetch fresh support info from the admin-configured backend.
// On failure (offline, low network, server down) we resolve with the
// cached copy so callers don't need to duplicate that fallback logic.
export async function fetchSupportInfo(): Promise<SupportInfo> {
  try {
    const res: any = await api.getSupportInfo();
    if (res?.success && res?.data) {
      const cw = res.data.chatwoot;
      const info: SupportInfo = {
        phone: typeof res.data.phone === 'string' ? res.data.phone : '',
        email: typeof res.data.email === 'string' ? res.data.email : '',
        address: typeof res.data.address === 'string' ? res.data.address : '',
        whatsapp: typeof res.data.whatsapp === 'string' ? res.data.whatsapp : '',
        whatsappChannelUrl:
          typeof res.data.whatsapp_channel_url === 'string' && res.data.whatsapp_channel_url.trim()
            ? res.data.whatsapp_channel_url.trim()
            : DEFAULT_WHATSAPP_CHANNEL_URL,
        chatwoot: cw ? {
          enabled: cw.enabled !== false,
          baseUrl: cw.base_url || 'https://chat.edata.com.ng',
          websiteToken: cw.website_token || '5b84b0982ffc4c0dbd189236',
        } : EMPTY_SUPPORT.chatwoot,
      };
      writeCachedSupportInfo(info);
      return info;
    }
  } catch {
    /* fall through to cache */
  }
  return readCachedSupportInfo();
}
