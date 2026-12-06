export interface ContactPromptData {
  should_show: boolean;
  should_show_nin_prompt?: boolean;
  is_forced: boolean;
  has_personal_info?: boolean;
  has_personal_name?: boolean;
  has_phone: boolean;
  has_whatsapp: boolean;
  has_kyc?: boolean;
  has_nin?: boolean;
  nin_verified_payvessel?: boolean;
  requires_nin?: boolean;
  has_funded?: boolean;
  firstname?: string;
  lastname?: string;
  phone?: string;
  whatsapp?: string;
  bvn_masked?: string | null;
  nin_masked?: string | null;
  tx_count?: number;
  deposit_count?: number;
  balance?: number;
  min_tx_count?: number;
  min_balance?: number;
  title?: string;
  subtitle?: string;
  submit_button_label?: string;
  dismiss_button_label?: string;
}

export interface WhatsappChannelStatus {
  channel_url: string;
  joined: boolean;
  joined_at?: string | null;
  prompt_count: number;
  last_prompted_at?: string | null;
  cooldown_hours?: number;
  eligible_now?: boolean;
  should_show: boolean;
  next_eligible_at?: string | null;
}

export interface UserProfile {
  id?: number | string;
  name: string;
  firstname?: string;
  lastname?: string;
  email: string;
  phone: string;
  whatsapp?: string;
  contact_prompt?: ContactPromptData;
  walletBalance: number;
  mainWallet?: number;
  commissionWallet?: number;
  bonusWallet?: number;
  bonusExpiresAt?: string | null;
  totalEffectiveBalance?: number;
  category: 'Basic User' | 'Referred User' | 'Premium User' | string;
  bvn: string;
  nin: string;
  hasKyc?: boolean;
  has_kyc?: boolean;
  bvnMasked?: string;
  ninMasked?: string;
  bvn_masked?: string;
  nin_masked?: string;
  isVerified: boolean;
  pinCode: string;
  hasPin: boolean;
  promoCode?: string;
  biometricsEnabled?: boolean;
  hasPendingUpgrade?: boolean;
  upgradeFee?: number;
  photo?: string | null;
  avatar?: string | null;
  picture?: string | null;
  virtualAccount?: VirtualAccount | null;
  virtualAccounts?: VirtualAccount[];
  bank_name?: string;
  bank_code?: string;
  account_name?: string;
  account_number?: string;
  account_number_masked?: string;
  has_bank_account?: boolean;
  whatsappChannelJoined?: boolean;
  whatsappChannelUrl?: string;
  whatsapp_channel?: WhatsappChannelStatus;
}

export type TransactionType = 'Airtime' | 'Data' | 'Electricity' | 'Cable TV' | 'Exam Token' | 'Wallet Funding' | 'Admin Transfer' | 'A2C' | 'Physical Product';

export interface Transaction {
  id: string;
  type: TransactionType;
  productName: string;
  amount: number;
  phoneOrMeter: string;
  operator?: string;
  reference: string;
  status: 'Pending' | 'Completed' | 'Failed';
  date: string;
  disputeRaised: boolean;
  disputeStatus?: 'Open' | 'Resolved' | 'Rejected';
  disputeNotes?: string;
  riskScore?: number; // 0 - 100
  riskAnalysis?: string;
  elecToken?: string | null;
  serialNumber?: string | null;
  pin?: string | null;
  pins?: any;
  rawDescription?: string | null;
  categoryId?: number | null;
  serviceName?: string | null;
  a2cPayable?: number | null;
  a2cBank?: string | null;
  fee?: number;
  grossAmount?: number;
  request_status?: string | null;
  product_name?: string | null;
  physical_category?: string | null;
}

export interface ProductItem {
  id: string;
  category: 'Airtime' | 'Data' | 'Electricity' | 'Cable' | 'Exam' | 'Cable TV' | 'Exam Token' | 'A2C';
  name: string;
  operator?: string;
  priceNormal: number;
  priceReferred: number;
  pricePremium: number;
  cost_price?: number;
  costPrice?: number;
  active: boolean;
  description?: string;
  planTypeId?: number | null;
  planTypeName?: string;
  image?: string | null;
  code?: string;
  serviceTypeId?: number | string;
  service_type_id?: number | string;
  planId?: number;
  bundle_id?: string | null;
  price?: number;
  isTop?: boolean;
  priorityOrder?: number;
  validityLabel?: string;
  durationDays?: number;
}

export interface ExamCardItem {
  id: number | string;
  name: string;
  slug?: string;
  code?: string;
  selling_price?: number;
  cost_price?: number;
  referred_price?: number;
  premium_price?: number;
  price: number;
  status?: number;
  is_active?: boolean;
  image?: string | null;
  description?: string;
}

export interface MarketerLeader {
  id: string;
  name: string;
  tier: 'LGA Leader' | 'State Leader' | 'Regional Leader' | 'National Leader';
  location: string;
  referrersCount: number;
  totalSales: number;
  earnings: number;
}

export interface AppNotification {
  id: number | string;
  title: string;
  message: string;
  type?: string;
  image?: string | null;
  target_group?: string;
  created_at: string;
  timestamp?: number;
  is_read: boolean;
  read_at?: string | null;
}

export interface VirtualAccount {
  id?: number | string;
  bank_name: string;
  account_number: string;
  account_name: string;
  provider?: string;
  is_primary?: boolean;
  badge?: string;
}

export interface DvaProviderInfo {
  code: string;
  name: string;
  provider_title: string;
  description?: string;
  badge?: string;
  requires_kyc: boolean;
  is_active: boolean;
  is_dashboard_priority: boolean;
  priority_rank: number;
  supported_banks?: string[];
  has_account: boolean;
  accounts: VirtualAccount[];
}

export interface ManualBank {
  bank_name: string;
  account_name: string;
  account_number: string;
}

export interface QuickAction {
  id: number | string;
  category_id?: number | null;
  service_type_id?: number | null;
  title: string;
  service_type: 'data' | 'airtime' | 'cable' | 'electricity' | 'exams' | 'a2c' | string;
  network: string;
  plan_id?: number | null;
  icon: string;
  display_order: number;
  status: number;
  is_available?: boolean;
}

export interface PlanTypeItem {
  id: number;
  name: string;
  description?: string;
  isTop?: boolean;
  sortOrder?: number;
}

// ── Dynamic Popup / Banner ──────────────────────────────────────────────
// Everything below is driven entirely by the admin panel via the /popups
// endpoint. The mobile app never hardcodes copy, images, action targets,
// or dismissibility — whatever the admin sets is what the user sees.
//
// `type` is a hint that lets the client choose an icon/accent — the admin
// can add new types on the backend without shipping a new build; unknown
// types fall back to the neutral "info" style.
export type PopupType =
  | 'update'        // Force / recommend an app update
  | 'rate'          // Ask the user to rate the app
  | 'info'          // Ask the user for information (opens `action_url`)
  | 'promo'         // Announce a promotion / discount
  | 'announcement'  // General notice
  | string;         // Future-proof: admin-defined types are allowed

export interface PopupBanner {
  id: number | string;
  title: string;
  message: string;
  image?: string | null;
  type?: PopupType;
  // Primary CTA — if `action_url` is present the button is shown. URLs can
  // be an external https link, a Play/App-Store link, or an in-app route
  // like `app://profile` (see PopupBanner.tsx for the resolver).
  action_label?: string | null;
  action_url?: string | null;
  // Secondary CTA (optional — most popups don't need it).
  secondary_label?: string | null;
  secondary_url?: string | null;
  // Force-update popups set this to false so the user can't dismiss the
  // popup without acting on the CTA.
  dismissible?: boolean;
  // When true the popup is shown once per device (default). When false the
  // popup shows every time until the admin marks it inactive.
  show_once?: boolean;
  // 'all' | 'basic' | 'referred' | 'premium' | 'guest' — filtered on
  // the client too, so the admin can broadcast to a specific tier.
  target_group?: string | null;
  display_order?: number;
  // 1 = active, 0 = inactive. Only active popups are ever rendered.
  status?: number | boolean;
  // Optional version gating — the admin can pin a popup to a range of
  // app versions (semver strings, inclusive). Leave blank for "all".
  min_app_version?: string | null;
  max_app_version?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DownlineUser {
  id: number | string;
  name: string;
  email: string;
  date: string;
  level: string;
}

export interface ReferralStep {
  step: number;
  title: string;
  desc: string;
}

export interface MarketerProfitShareData {
  month_period: string;
  month_label: string;
  leadership_level: string;
  tier_name: string;
  tier_share_pct: number;
  tier_share_label: string;
  current_month_earned: number;
  current_month_earned_formatted: string;
  today_earned: number;
  today_earned_formatted: string;
  active_resellers_count: number;
  total_reseller_transactions: number;
  target_resellers_required: number;
  target_met: boolean;
  target_percent: number;
  days_remaining: number;
  settlement_date: string;
  commission_wallet_balance: number;
  commission_wallet_formatted: string;
  status_label: string;
}

export interface ReferralConfig {
  banner_title: string;
  banner_subtitle: string;
  case1_label: string;
  case1_desc: string;
  case2_label: string;
  case2_desc: string;
  case3_label: string;
  case3_desc: string;
  referral_code: string;
  referral_link: string;
  commission_wallet_balance: number;
  total_referrals_count: number;
  downlines: DownlineUser[];
  how_it_works: ReferralStep[];
  profit_share?: MarketerProfitShareData;
  payout_config?: PayoutConfig;
}

export interface PayoutBankAccount {
  is_configured: boolean;
  bank_name?: string;
  bank_code?: string;
  account_number_masked?: string;
  account_name?: string;
}

export interface CustomerWithdrawalItem {
  id: number;
  reference: string;
  amount: number;
  fee: number;
  net_amount: number;
  bank_name: string;
  account_number: string;
  account_name: string;
  status: number;
  status_label: string;
  execution_mode?: string;
  created_at: string;
  processed_at?: string | null;
  admin_notes?: string | null;
}

export interface PayoutConfig {
  is_enabled?: boolean;
  notice_message?: string | null;
  min_amount: number;
  fee: number;
  bank_account: PayoutBankAccount;
  recent_payouts: CustomerWithdrawalItem[];
}



export interface AirtimeTypeItem {
  id: number;
  service_type_id?: number | null;
  name: string;
  code: string;
  amounts?: number[];
  discount_percent?: number | null;
  amount_discounts?: Record<string, number> | null;
  fixed_discounts?: Record<string, number> | null;
  amount_discount_percents?: Record<string, number> | null;
  description?: string;
  status?: number;
}

export interface ElectricityDisco {
  id: number | string;
  name: string;
  slug: string;
  code?: string;
  status?: number;
  is_active?: boolean;
  selling_price?: number;
  cost_price?: number;
  referred_price?: number;
  premium_price?: number;
  price?: number;
  min_amount?: number;
  max_amount?: number;
  meter_types?: string[];
  amounts?: number[];
  preset_amounts?: number[];
  discount_percent?: number | null;
  amount_discounts?: Record<string, number> | null;
  fixed_discounts?: Record<string, number> | null;
  amount_discount_percents?: Record<string, number> | null;
  is_manual?: boolean;
  image?: string | null;
  icon?: string | null;
  description?: string;
  fullName?: string;
}

export interface CablePlan {
  id: number | string;
  service_type_id: number | string;
  operator?: string;
  name: string;
  plan_name: string;
  bundle_id?: string;
  price: number;
  priceNormal?: number;
  selling_price?: number;
  referred_price?: number;
  premium_price?: number;
  status?: number;
}

export interface CableProvider {
  id: number | string;
  name: string;
  slug: string;
  code?: string;
  status?: number;
  is_active?: boolean;
  image?: string | null;
  icon?: string | null;
  description?: string;
  plans?: CablePlan[];
}

// --- App Version & Force Update Governance ---
export type AppUpdateType = 'FORCE' | 'FLEXIBLE' | 'NONE';

export interface AppVersionData {
  platform?: 'android' | 'ios';
  store_name?: string;
  button_label?: string;
  update_required: boolean;
  update_type: AppUpdateType;
  is_expired: boolean;
  days_to_expire: number;
  deadline_date?: string | null;
  deadline_formatted?: string | null;
  latest_version: string;
  installed_version: string;
  min_version?: string;
  title: string;
  message: string;
  release_notes: string[];
  store_url?: string;
  app_store_url?: string | null;
  play_store_url: string;
  market_url?: string;
  direct_apk_url?: string | null;
  support_whatsapp?: string;
}

// ==========================================
// PHYSICAL PRODUCTS & HARDWARE SERVICES TYPES
// ==========================================
export type PhysicalProductCategory = 'prepaid_meter' | 'installment_phone' | 'pos_device' | 'solar' | 'others';

export interface PhysicalProductServiceCard {
  key: PhysicalProductCategory;
  title: string;
  description: string;
  icon: string;
  badge: string;
  admin_fee: number;
  meter_types?: string[];
  discos?: { id: string; name: string }[];
  brands?: string[];
  types?: string[];
}

export interface PhysicalProductPlan {
  id: number;
  plan_name: string;
  duration_value: number;
  duration_type: string;
  frequency_label: string;
  installment_amount: number;
  total_amount: number;
  shipping_badge?: string | null;
}

export interface PhysicalProductItem {
  id: number;
  name: string;
  slug: string;
  category: PhysicalProductCategory;
  brand?: string | null;
  model_name?: string | null;
  model_number?: string | null;
  price: number;
  basic_admin_fee: number;
  premium_admin_fee: number;
  effective_admin_fee: number;
  featured_image?: string | null;
  gallery_images: string[];
  specs?: Record<string, any>;
  specifications?: Record<string, any>;
  description?: string | null;
  in_stock: boolean;
  plans: PhysicalProductPlan[];
  post_payment_notice?: string | null;
}

export interface NigeriaLga {
  id: number;
  name: string;
}

export interface NigeriaState {
  id: number;
  name: string;
  zone?: string | null;
  lgas: NigeriaLga[];
}

export interface PhysicalProductSubmitPayload {
  service_type: PhysicalProductCategory;
  product_id?: number;
  plan_id?: number;
  buying_for: 'personal' | 'third_party';
  applicant_name: string;
  applicant_phone: string;
  applicant_nin?: string;
  applicant_bvn?: string;
  state: string;
  lga: string;
  delivery_address: string;
  transaction_pin: string;
  disco?: string;
  meter_type?: string;
  has_old_meter?: boolean | number;
  old_meter_number?: string;
  name_on_bill?: string;
  brand?: string;
  pos_type?: string;
  selected_specs?: string;
  notes?: string;
}

export interface PhysicalProductSubmitResponse {
  success: boolean;
  message?: string;
  reference?: string;
  request_id?: number;
  admin_fee_paid?: number;
  wallet_balance?: number;
  post_payment_notice?: string;
  live_chat_url?: string;
  error?: string;
  error_code?: string;
  remaining_attempts?: number;
  lockout_remaining_seconds?: number;
  required_amount?: number;
  available_balance?: number;
  shortfall?: number;
}

export interface DashboardSliderItem {
  id: number;
  title: string;
  description: string;
  icon: string;
  target_route?: string;
  display_order?: number;
  status?: number;
}

// ==========================================
// REFERRAL & REWARDS PROGRAMME TYPES
// ==========================================
export interface ReferralCampaignSummary {
  id: number;
  name: string;
  slug: string;
  status: string;
  status_label: string;
  start_date: string;
  end_date: string;
  is_running: boolean;
}

export interface ReferralCampaignDetail {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  banner_url?: string | null;
  start_date: string;
  end_date: string;
  status: string;
  status_label: string;
  is_running: boolean;
  points_direct_referral: number;
  points_qualifying_transaction: number;
  points_indirect_referral: number;
  max_referral_depth: number;
  require_app_activation: boolean;
  require_wallet_funding: boolean;
  min_qualifying_tx_amount: number;
  max_points_per_user?: number | null;
  progress_percent: number;
  seconds_remaining: number;
  tie_breaking_rule: string;
}

export interface ReferralCampaignRewardItem {
  id?: number;
  rank_position: number;
  position_label: string;
  reward_name: string;
  reward_type: string;
  reward_value?: number | null;
  display_value: string;
  description?: string | null;
  min_points_required: number;
  min_direct_referrals_required: number;
  eligibility_notes?: string | null;
  fulfillment_status?: string;
  winner_name?: string | null;
  is_my_win?: boolean;
}

export interface ReferralLeaderboardEntry {
  rank: number | null;
  user_id: number;
  display_name: string;
  initials: string;
  avatar_url?: string | null;
  referral_code?: string | null;
  total_points: number;
  direct_referrals_count: number;
  qualifying_transactions_count: number;
  indirect_referrals_count: number;
  successful_referrals: number;
  campaigns_participated_count?: number;
  campaigns_won_count?: number;
  total_participants?: number;
  is_disqualified?: boolean;
  disqualified_reason?: string | null;
  last_point_at?: string | null;
  reward?: {
    id: number;
    reward_name: string;
    reward_type: string;
    display_value: string;
  } | null;
}

export interface ReferralRewardsOverviewData {
  campaign: ReferralCampaignDetail | null;
  campaigns: ReferralCampaignSummary[];
  rewards: ReferralCampaignRewardItem[];
  my_campaign_stats: {
    total_points: number;
    current_rank: number | null;
    total_participants: number;
    direct_referrals_count: number;
    qualifying_transactions_count: number;
    indirect_referrals_count: number;
    is_disqualified: boolean;
    disqualified_reason?: string | null;
    points_to_top_3?: number | null;
  } | null;
  my_all_time_stats: {
    total_points: number;
    current_rank: number | null;
    total_participants: number;
    direct_referrals_count: number;
    qualifying_transactions_count: number;
    indirect_referrals_count: number;
    campaigns_participated_count: number;
    campaigns_won_count: number;
  };
  referral_info: {
    referral_code: string;
    referral_link: string;
    total_direct_referrals: number;
    total_indirect_referrals: number;
    activated_referrals: number;
    qualified_transactions: number;
  };
  top_three_preview: ReferralLeaderboardEntry[];
}

export interface ReferralLeaderboardData {
  scope: 'campaign' | 'all_time';
  campaign: {
    id: number;
    name: string;
    status: string;
    status_label: string;
    start_date: string;
    end_date: string;
    progress_percent: number;
    seconds_remaining: number;
  } | null;
  entries: ReferralLeaderboardEntry[];
  total: number;
  page: number;
  limit: number;
  is_snapshot: boolean;
  my_entry: ReferralLeaderboardEntry;
}

export interface ReferredNetworkItem {
  id: number;
  referred_user_id: number;
  display_name: string;
  initials: string;
  avatar_url?: string | null;
  masked_email: string;
  masked_phone: string;
  generation: number;
  generation_label: string;
  status: string;
  is_suspicious: boolean;
  app_activated: boolean;
  wallet_funded: boolean;
  has_qualifying_tx: boolean;
  points_earned: number;
  registered_at: string;
}

export interface ReferralPointHistoryItem {
  id: number;
  campaign_id: number | null;
  campaign_name: string;
  event_type: string;
  event_label: string;
  points: number;
  balance_after_campaign: number;
  balance_after_all_time: number;
  generation: number;
  referred_user_name?: string | null;
  status: string;
  description: string;
  reason?: string | null;
  created_at: string;
}

export interface ReferralCampaignRulesData {
  campaign: {
    id: number;
    name: string;
    description?: string | null;
    start_date: string;
    end_date: string;
    status: string;
    status_label: string;
  } | null;
  point_allocation_rules: {
    level: string;
    description: string;
    points: number;
  }[];
  objectives: string;
  eligibility_criteria: string;
  winner_selection_criteria: string;
  disqualification_conditions: string;
  reward_distribution_conditions: string;
  rules_and_regulations: string;
  rewards: ReferralCampaignRewardItem[];
}
