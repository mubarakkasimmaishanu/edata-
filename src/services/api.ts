import { Capacitor } from '@capacitor/core';

export function getClientPlatform(): 'android' | 'ios' | 'web' {
  if (Capacitor.isNativePlatform()) {
    const p = Capacitor.getPlatform();
    return p === 'ios' ? 'ios' : 'android';
  }
  return 'web';
}

export const API_BASE_URL = (() => {
  if (typeof window !== 'undefined' && !Capacitor.isNativePlatform()) {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://localhost/edata/api';
    }
    return `${window.location.origin}/api`;
  }
  return (import.meta as any).env.VITE_YII_API_URL || 'https://edata.com.ng/api';
})();

export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const hostBase = API_BASE_URL.replace(/\/api\/?.*$/, '').replace(/\/index\.php\/?.*$/, '');
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${hostBase}${cleanPath}`;
}

export function getAuthToken(): string | null {
  const token = localStorage.getItem('edata_token');
  if (!token || token === 'google-sandbox-token' || token === 'undefined' || token === 'null') {
    return null;
  }
  return token;
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('edata_token', token);
  } else {
    localStorage.removeItem('edata_token');
  }
}

function readStoredMerchantContext(): { merchantSlug?: string; merchantId?: string } {
  try {
    const expRaw = localStorage.getItem('edata_merchant_expires_at');
    const exp = expRaw ? parseInt(expRaw, 10) : 0;
    if (exp && !Number.isNaN(exp) && Date.now() >= exp) {
      return {};
    }
    const slug = localStorage.getItem('edata_merchant_slug');
    const id = localStorage.getItem('edata_merchant_id');
    return {
      ...(slug && slug.trim() ? { merchantSlug: slug.trim().toUpperCase() } : {}),
      ...(id && id.trim() ? { merchantId: id.trim() } : {}),
    };
  } catch {
    return {};
  }
}

async function request(endpoint: string, options: RequestInit = {}, silent: boolean = false) {
  const token = getAuthToken();

  const publicEndpoints = [
    '/login', '/signup', '/signup-request', '/signup-verify',
    '/signup-complete', '/google-auth', '/detect-network',
    '/forgot-password', '/reset-password', '/quick-actions', '/services', '/support',
    // Popups need to render on the auth screen too (force-update, promo
    // teasers for prospective users), so keep the endpoint public — the
    // backend can still gate per-user popups by looking at the token
    // when one is sent.
    '/popups',
    '/app-config',
    '/physical-products-services',
    '/physical-products-catalog',
    '/physical-products-states-lgas',
  ];

  const isPublic = publicEndpoints.some(p => endpoint.startsWith(p));
  if (!isPublic && !token) {
    if (silent) return { success: false, error: 'Unauthorized' };
    throw new Error('401 Unauthorized: No authentication token provided.');
  }

  const authEndpoints = ['/signup', '/signup-request', '/signup-verify', '/signup-complete', '/google-auth'];
  const isAuthSignupEndpoint = authEndpoints.some(p => endpoint === p || endpoint.startsWith(p + '?'));
  const merchantCtx = isAuthSignupEndpoint ? {} : readStoredMerchantContext();
  const headers = {
    'Content-Type': 'application/json',
    'X-Platform': getClientPlatform(),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(merchantCtx.merchantId ? { 'X-Merchant-Id': merchantCtx.merchantId } : {}),
    ...(merchantCtx.merchantSlug ? { 'X-Merchant-Slug': merchantCtx.merchantSlug } : {}),
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    let data: any = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }

    const isAuthError =
      response.status === 401 ||
      (data && (data.status === 401 || data.code === 401));

    if (isAuthError && !isPublic) {
      setAuthToken(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('edata-auth-expired'));
      }
    }

    if (!response.ok || (data && data.success === false)) {
      if (silent) return data || { success: false, code: response.status, status: response.status };
      let msg = data?.error || data?.message;
      if (!msg) {
        if (response.status === 401) {
          msg = 'Session expired. Please log in again.';
        } else if (response.status === 404 || response.status === 405) {
          msg = 'Service endpoint currently unavailable. Please try again.';
        } else if (response.status >= 500) {
          msg = 'Server encountered an issue. Please try again shortly.';
        } else {
          msg = 'Unable to complete request. Please try again.';
        }
      }
      throw new Error(msg);
    }

    return data || { success: true };
  } catch (err: any) {
    if (silent) return { success: false };
    if (err.name === 'TypeError' || err.message === 'Failed to fetch' || err.message?.includes('fetch')) {
      throw new Error('Network connection issue. Please check your internet connection.');
    }
    throw err;
  }
}

export const api = {
  async logout(pushToken?: string) {
    try {
      await request('/logout', {
        method: 'POST',
        body: JSON.stringify({
          platform: getClientPlatform(),
          ...(pushToken ? { push_token: pushToken } : {}),
        }),
      }, true);
    } catch {
      // Best-effort logout
    } finally {
      setAuthToken(null);
    }
  },
  async login(email: string, password: string) {
    const data = await request('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, platform: getClientPlatform() }),
    });
    if (data.success && data.data?.token) {
      setAuthToken(data.data.token);
    }
    return data;
  },

  async googleAuth(params: {
    id_token?: string;
    access_token?: string;
    email?: string;
    name?: string;
    picture?: string;
    firstname?: string;
    lastname?: string;
    referral_code?: string;
    install_referrer?: string;
    click_id?: string;
    platform?: string;
  }) {
    const merchantCtx = readStoredMerchantContext();
    const explicitRef = params.referral_code ? params.referral_code.trim().toUpperCase() : undefined;
    const useStoredMerchant = !explicitRef || explicitRef === merchantCtx.merchantSlug;
    const refCode = explicitRef || localStorage.getItem('edata_pending_referral') || merchantCtx.merchantSlug || undefined;
    const installReferrer = params.install_referrer || localStorage.getItem('edata_raw_install_referrer') || undefined;
    const clickId = params.click_id || localStorage.getItem('edata_pending_click_id') || undefined;

    const payload = {
      platform: getClientPlatform(),
      ...params,
      ...(refCode ? { referral_code: refCode } : {}),
      ...(useStoredMerchant && merchantCtx.merchantSlug ? { merchant_slug: merchantCtx.merchantSlug } : {}),
      ...(useStoredMerchant && merchantCtx.merchantId ? { merchant_id: merchantCtx.merchantId } : {}),
      ...(installReferrer ? { install_referrer: installReferrer } : {}),
      ...(clickId ? { click_id: clickId } : {}),
    };

    const data = await request('/google-auth', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.success && data.data?.token) {
      setAuthToken(data.data.token);
    }
    return data;
  },


  async getProfile(silent = false) {
    return request('/profile', {}, silent);
  },

  async updateProfile(data: { firstname?: string; lastname?: string; phone?: string; whatsapp?: string; nin?: string; bvn?: string }) {
    return request('/update-profile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async setPin(pin: string, confirmPin?: string) {
    return request('/set-pin', {
      method: 'POST',
      body: JSON.stringify({ pin, confirm_pin: confirmPin || pin }),
    });
  },

  async uploadPhoto(photoBase64: string) {
    return request('/upload-photo', {
      method: 'POST',
      body: JSON.stringify({ photo_base64: photoBase64 }),
    });
  },

  async getWallet(silent = false) {
    return request('/wallet', {}, silent);
  },

  async walletCheck(silent = true) {
    return request('/wallet-check', {}, silent);
  },

  async initPayvessel(amount: number) {
    return request('/payvessel-init', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },

  async verifyPayvessel(reference: string) {
    return request('/payvessel-verify', {
      method: 'POST',
      body: JSON.stringify({ reference }),
    });
  },



  async initPaystack(amount: number) {
    return request('/paystack-init', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  },

  async getDvaProviders(silent = false) {
    return request('/dva-providers', {}, silent);
  },

  async generateDvaAccount(provider: string, data?: { bvn?: string; nin?: string }) {
    return request('/dva-generate', {
      method: 'POST',
      body: JSON.stringify({ provider, ...(data || {}) }),
    });
  },

  async generateVirtualAccount(data?: { bvn?: string; nin?: string }, provider?: string) {
    return request('/dva-generate', {
      method: 'POST',
      body: JSON.stringify({ provider: provider || 'katpay', ...(data || {}) }),
    });
  },

  async revealKyc(pin: string) {
    return request('/reveal-kyc', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
  },

  async submitManualDeposit(amount: number, reference: string, accountName?: string) {
    return request('/manual-deposit', {
      method: 'POST',
      body: JSON.stringify({ amount, reference, account_name: accountName }),
    });
  },

  async getTransactions(silent = false) {
    return request('/transactions', {}, silent);
  },

  
  async getCableProviders(silent = false) {
    try {
      const res = await request('/cable-providers', {}, silent);
      if (res && res.success && res.data) {
        return res;
      }
    } catch {}
    return request('/services', {}, silent);
  },

    async getElectricityDiscos(silent = false) {
    try {
      const res = await request('/electricity-discos', {}, silent);
      if (res && res.success && res.data) {
        return res;
      }
    } catch {}
    return request('/services', {}, silent);
  },

  async getServices(silent = false) {
    return request('/services', {}, silent);
  },

  async detectNetwork(phone: string) {
    return request(`/detect-network?phone=${encodeURIComponent(phone)}`);
  },


  async validateMeterOrSmartcard(serviceId: number | string, number: string, meterType?: string) {
    return request('/validate', {
      method: 'POST',
      body: JSON.stringify({ service_id: serviceId, number, meter_type: meterType }),
    });
  },

  async validatePromo(code: string, serviceId: number | string, amount: number) {
    return request('/promo', {
      method: 'POST',
      body: JSON.stringify({ code, service_id: serviceId, amount }),
    });
  },

  async purchase(params: {
    service_id: number | string;
    amount: number;
    target_number: string;
    transaction_pin: string;
    meter_type?: string;
    phone?: string;
    airtime_type?: string;
    airtime_type_id?: number | string;
    quantity?: number;
    plan_id?: number | string;
    promo_id?: number | string;
    promo_code?: string;
    bank_name?: string;
    account_number?: string;
  }) {
    return request('/purchase', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async upgrade(transactionPin: string) {
    return request('/upgrade', {
      method: 'POST',
      body: JSON.stringify({ transaction_pin: transactionPin }),
    });
  },

  async changePin(currentPin: string, newPin: string, confirmPin: string) {
    return request('/change-pin', {
      method: 'POST',
      body: JSON.stringify({ current_pin: currentPin, new_pin: newPin, confirm_pin: confirmPin }),
    });
  },

  async validatePin(pin: string) {
    return request('/validate-pin', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
  },

  async forgotPassword(email: string) {
    return request('/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(email: string, code: string, newPassword: string, confirmPassword?: string) {
    return request('/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, new_password: newPassword, confirm_password: confirmPassword }),
    });
  },

  async forgotPinRequest() {
    return request('/forgot-pin', {
      method: 'POST',
      body: JSON.stringify({ step: 'request' }),
    });
  },

  async forgotPinVerify(code: string, newPin: string, confirmPin: string) {
    return request('/forgot-pin', {
      method: 'POST',
      body: JSON.stringify({ step: 'verify', code, new_pin: newPin, confirm_pin: confirmPin }),
    });
  },

  async signupRequest(email: string, referralCode?: string, installReferrer?: string, clickId?: string) {
    const merchantCtx = readStoredMerchantContext();
    const explicitRef = referralCode ? referralCode.trim().toUpperCase() : undefined;
    const useStoredMerchant = !explicitRef || explicitRef === merchantCtx.merchantSlug;
    const finalRef = explicitRef || localStorage.getItem('edata_pending_referral') || merchantCtx.merchantSlug || undefined;
    const finalInstall = installReferrer || localStorage.getItem('edata_raw_install_referrer') || undefined;
    const finalClick = clickId || localStorage.getItem('edata_pending_click_id') || undefined;

    return request('/signup-request', {
      method: 'POST',
      body: JSON.stringify({
        email,
        referral_code: finalRef,
        ...(useStoredMerchant && merchantCtx.merchantSlug ? { merchant_slug: merchantCtx.merchantSlug } : {}),
        ...(useStoredMerchant && merchantCtx.merchantId ? { merchant_id: merchantCtx.merchantId } : {}),
        install_referrer: finalInstall,
        click_id: finalClick,
      }),
    });
  },

  async signupVerify(email: string, code: string) {
    return request('/signup-verify', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
  },

  async signupComplete(
    email: string,
    code: string,
    password: string,
    confirmPassword?: string,
    transactionPin?: string,
    referralCode?: string,
    firstname?: string,
    lastname?: string,
    phone?: string,
    installReferrer?: string,
    clickId?: string
  ) {
    const merchantCtx = readStoredMerchantContext();
    const explicitRef = referralCode ? referralCode.trim().toUpperCase() : undefined;
    const useStoredMerchant = !explicitRef || explicitRef === merchantCtx.merchantSlug;
    const finalRef = explicitRef || localStorage.getItem('edata_pending_referral') || merchantCtx.merchantSlug || undefined;
    const finalInstall = installReferrer || localStorage.getItem('edata_raw_install_referrer') || undefined;
    const finalClick = clickId || localStorage.getItem('edata_pending_click_id') || undefined;

    return request('/signup-complete', {
      method: 'POST',
      body: JSON.stringify({
        email,
        code,
        password,
        confirm_password: confirmPassword || password,
        transaction_pin: transactionPin,
        referral_code: finalRef,
        ...(useStoredMerchant && merchantCtx.merchantSlug ? { merchant_slug: merchantCtx.merchantSlug } : {}),
        ...(useStoredMerchant && merchantCtx.merchantId ? { merchant_id: merchantCtx.merchantId } : {}),
        firstname,
        lastname,
        phone,
        install_referrer: finalInstall,
        click_id: finalClick,
      }),
    });
  },

  async claimReferral(referralCode: string) {
    return request('/claim-referral', {
      method: 'POST',
      body: JSON.stringify({ referral_code: referralCode }),
    });
  },

  async getNotifications(silent = false) {
    return request(`/notifications?_t=${Date.now()}`, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
      },
    }, silent);
  },

  async markNotificationRead(id?: number | string | 'all') {
    const payload = JSON.stringify({ id: id ?? 'all', notification_id: id ?? 'all' });
    try {
      return await request('/notifications/read', {
        method: 'POST',
        body: payload,
      });
    } catch {
      return await request('/notifications-read', {
        method: 'POST',
        body: payload,
      });
    }
  },

  async deleteNotification(id?: number | string | 'all') {
    const payload = JSON.stringify({ id: id ?? 'all', notification_id: id ?? 'all' });
    try {
      return await request('/notifications/delete', {
        method: 'POST',
        body: payload,
      });
    } catch {
      return await request('/notifications-delete', {
        method: 'POST',
        body: payload,
      });
    }
  },

  async deleteAccount(password: string) {
    return request('/delete-account', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('photo', file);
    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}/upload-photo`, {
      method: 'POST',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    return response.json();
  },

  async validatePromoCode(code: string, amount: number, serviceTypeId?: number | string) {
    return request('/validate-promo', {
      method: 'POST',
      body: JSON.stringify({ code, amount, service_type_id: serviceTypeId }),
    });
  },

  async getQuickActions(silent = false) {
    return request('/quick-actions', {}, silent);
  },
  async getDashboardSliders(silent = true) {
    return request(`/dashboard-sliders?_t=${Date.now()}`, {}, silent);
  },

  async getSupportInfo() {
    return request('/support');
  },

  // Fetch admin-managed popup banners. Public endpoint — works with or
  // without a token; the backend returns guest-only popups when there is
  // no bearer. `appVersion` and `platform` are forwarded so the server can
  // gate popups to a specific mobile version range and native platform.
  async getPopups(silent = false, appVersion?: string, platform?: string) {
    const params = new URLSearchParams();
    if (appVersion) params.append('app_version', appVersion);
    if (platform) params.append('platform', platform);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request(`/popups${qs}`, {
      headers: {
        ...(appVersion ? { 'X-App-Version': appVersion } : {}),
        ...(platform ? { 'X-Platform': platform } : {}),
      }
    }, silent);
  },

  async getReferralConfig(silent = false) {
    return request('/referral-config', {}, silent);
  },

  async savePayoutAccount(data: {
    bank_name: string;
    bank_code?: string;
    account_number: string;
    account_name: string;
    transaction_pin?: string;
  }) {
    return request('/save-payout-account', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async requestReferralWithdraw(data: {
    amount: number;
    transaction_pin: string;
  }) {
    return request('/referral-withdraw', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Register Firebase Cloud Messaging (FCM) Push Device Token
  async registerPushToken(token: string, platform: string = 'android') {
    return request('/register-push-token', {
      method: 'POST',
      body: JSON.stringify({ push_token: token, token, platform }),
    }, true);
  },

  // Handshake for App Version, Force Update, and Days-to-Expire Countdown (WhatsApp/OPay/Moniepoint standard)
  async getAppConfig(platform: string = 'android', appVersion?: string, silent = true) {
    const params = new URLSearchParams();
    if (platform) params.append('platform', platform);
    if (appVersion) params.append('app_version', appVersion);
    params.append('_t', String(Date.now()));
    return request(`/app-config?${params.toString()}`, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        ...(appVersion ? { 'X-App-Version': appVersion } : {}),
        ...(platform ? { 'X-Platform': platform } : {}),
      }
    }, silent);
  },

  // --- Physical Products & Hardware Requests ---
  async getPhysicalProductServices() {
    return request('/physical-products-services');
  },

  async getPhysicalProductsStatesLgas() {
    return request('/physical-products-states-lgas');
  },

  async getPhysicalProductsCatalog(category?: string, search?: string) {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (search) params.append('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request(`/physical-products-catalog${query}`);
  },

  async getPhysicalProductsProfileData() {
    return request('/physical-products-profile-data');
  },

  async submitPhysicalProductRequest(data: any) {
    return request('/physical-products-submit', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // --- Daily Price List Generator ---
  async getPriceList(networkIds?: number[], planTypeIds?: number[]) {
    const params = new URLSearchParams();
    if (networkIds && networkIds.length > 0) {
      networkIds.forEach((id) => params.append('network_ids[]', String(id)));
    }
    if (planTypeIds && planTypeIds.length > 0) {
      planTypeIds.forEach((id) => params.append('plan_type_ids[]', String(id)));
    }
    const query = params.toString() ? '?' + params.toString() : '';
    return request('/price-list' + query);
  },

  // --- Official WhatsApp Channel Tracking ---
  async getWhatsappChannelStatus(silent = true) {
    return request('/whatsapp-channel-status', {}, silent);
  },

  async updateWhatsappChannelStatus(
    action: 'joined' | 'already_joined' | 'dismissed' | 'shown',
    source: string = 'banner'
  ) {
    return request('/whatsapp-channel-status', {
      method: 'POST',
      body: JSON.stringify({ action, source }),
    }, true);
  },

  // --- Referral & Rewards Programme ---
  async getReferralRewardsOverview(campaignId?: number | null, silent = false) {
    const qs = campaignId ? `?campaign_id=${encodeURIComponent(String(campaignId))}` : '';
    return request(`/referral-rewards/overview${qs}`, {}, silent);
  },

  async getReferralRewardsLeaderboard(params?: {
    scope?: 'campaign' | 'all_time';
    campaign_id?: number | null;
    page?: number;
    limit?: number;
    search?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.scope) qs.append('scope', params.scope);
    if (params?.campaign_id) qs.append('campaign_id', String(params.campaign_id));
    if (params?.page) qs.append('page', String(params.page));
    if (params?.limit) qs.append('limit', String(params.limit));
    if (params?.search) qs.append('search', params.search);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/referral-rewards/leaderboard${query}`);
  },

  async getReferralRewardsMyReferrals(params?: {
    filter?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.filter) qs.append('filter', params.filter);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.limit) qs.append('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/referral-rewards/my-referrals${query}`);
  },

  async getReferralRewardsPointHistory(params?: {
    campaign_id?: number | null;
    event_type?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.campaign_id) qs.append('campaign_id', String(params.campaign_id));
    if (params?.event_type) qs.append('event_type', params.event_type);
    if (params?.page) qs.append('page', String(params.page));
    if (params?.limit) qs.append('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/referral-rewards/point-history${query}`);
  },

  async getReferralRewardsCampaignRules(campaignId?: number | null) {
    const qs = campaignId ? `?campaign_id=${encodeURIComponent(String(campaignId))}` : '';
    return request(`/referral-rewards/campaign-rules${qs}`);
  },
};
