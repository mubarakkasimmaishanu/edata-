import React, { useState, useEffect, useMemo } from 'react';
import { Capacitor } from '@capacitor/core';
import { Clipboard } from '@capacitor/clipboard';
import {
  UserProfile,
  ReferralRewardsOverviewData,
  ReferralLeaderboardData,
  ReferralLeaderboardEntry,
  ReferredNetworkItem,
  ReferralPointHistoryItem,
  ReferralCampaignRulesData,
} from '../types';
import { api } from '../services/api';
import { useToast } from './Toast';
import { useTheme } from '../context/ThemeContext';
import {
  ChevronLeft,
  Trophy,
  Crown,
  Medal,
  Award,
  Gift,
  Users,
  UserPlus,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Clock,
  ShieldCheck,
  Search,
  ChevronRight,
  Sparkles,
  BookOpen,
  History,
  MessageSquare,
  ArrowUpRight,
  AlertCircle,
  Zap,
  Wallet as WalletIcon,
} from 'lucide-react';
import { FaWhatsapp, FaShareNodes } from 'react-icons/fa6';

const OfficialWhatsApp = ({ className = 'w-4 h-4' }: { className?: string }) => {
  const Icon = FaWhatsapp as any;
  return <Icon className={className} />;
};

const OfficialShareNodes = ({ className = 'w-4 h-4' }: { className?: string }) => {
  const Icon = FaShareNodes as any;
  return <Icon className={className} />;
};

interface ReferralRewardsScreenProps {
  currentUser: UserProfile;
  onBack: () => void;
  onNavigate?: (view: string) => void;
}

type MainTab = 'overview' | 'leaderboard' | 'network' | 'rules';
type LeaderboardFilter = 'campaign' | 'all_time' | 'performance';
type NetworkSubTab = 'users' | 'history';

function formatCountdown(seconds: number): string {
  if (!seconds || seconds <= 0) return 'Ended';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

function formatDateShort(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const normalized = String(dateStr).replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

function AvatarBadge({
  avatarUrl,
  initials,
  sizeClass = 'w-10 h-10 text-xs',
  ringClass = 'border-slate-700',
}: {
  avatarUrl?: string | null;
  initials: string;
  sizeClass?: string;
  ringClass?: string;
}) {
  const [imgError, setImgError] = useState(false);
  return (
    <div
      className={`${sizeClass} rounded-full border-2 ${ringClass} bg-sky-600 flex items-center justify-center font-black text-white overflow-hidden shrink-0 shadow-md`}
    >
      {avatarUrl && !imgError ? (
        <img
          src={avatarUrl}
          alt={initials}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <span>{initials || 'ED'}</span>
      )}
    </div>
  );
}

export default function ReferralRewardsScreen({
  currentUser,
  onBack,
  onNavigate,
}: ReferralRewardsScreenProps) {
  const toast = useToast();
  const { theme } = useTheme();

  const [activeTab, setActiveTab] = useState<MainTab>('overview');
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overview, setOverview] = useState<ReferralRewardsOverviewData | null>(null);

  // Leaderboard tab state
  const [lbFilter, setLbFilter] = useState<LeaderboardFilter>('campaign');
  const [lbSearch, setLbSearch] = useState('');
  const [loadingLb, setLoadingLb] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<ReferralLeaderboardData | null>(null);

  // My Network & History tab state
  const [networkSubTab, setNetworkSubTab] = useState<NetworkSubTab>('users');
  const [referralFilter, setReferralFilter] = useState<'all' | 'direct' | 'indirect' | 'qualified' | 'pending'>('all');
  const [loadingNetwork, setLoadingNetwork] = useState(false);
  const [networkItems, setNetworkItems] = useState<ReferredNetworkItem[]>([]);
  const [networkSummary, setNetworkSummary] = useState({
    total_direct: 0,
    total_indirect: 0,
    app_activated_count: 0,
    wallet_funded_count: 0,
    qualified_tx_count: 0,
  });
  const [historyItems, setHistoryItems] = useState<ReferralPointHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Rules tab state
  const [rulesData, setRulesData] = useState<ReferralCampaignRulesData | null>(null);
  const [loadingRules, setLoadingRules] = useState(false);

  // Copy states
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadOverview = async (campId?: number | null) => {
    setLoadingOverview(true);
    try {
      const res = await api.getReferralRewardsOverview(campId ?? selectedCampaignId);
      if (res?.success && res?.data) {
        setOverview(res.data);
        if (!campId && !selectedCampaignId && res.data.campaign?.id) {
          setSelectedCampaignId(res.data.campaign.id);
        }
      }
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load Referral & Rewards overview.');
    } finally {
      setLoadingOverview(false);
    }
  };

  const loadLeaderboard = async (scope: 'campaign' | 'all_time', campId?: number | null, q?: string) => {
    setLoadingLb(true);
    try {
      const res = await api.getReferralRewardsLeaderboard({
        scope,
        campaign_id: scope === 'campaign' ? (campId ?? selectedCampaignId) : undefined,
        limit: 50,
        search: q !== undefined ? q : lbSearch,
      });
      if (res?.success && res?.data) {
        setLeaderboardData(res.data);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load leaderboard.');
    } finally {
      setLoadingLb(false);
    }
  };

  const loadMyReferrals = async (filterVal = referralFilter) => {
    setLoadingNetwork(true);
    try {
      const res = await api.getReferralRewardsMyReferrals({ filter: filterVal, limit: 50 });
      if (res?.success && res?.data) {
        setNetworkItems(res.data.items || []);
        if (res.data.summary) setNetworkSummary(res.data.summary);
      }
    } catch {
      /* silent */
    } finally {
      setLoadingNetwork(false);
    }
  };

  const loadPointHistory = async (campId?: number | null) => {
    setLoadingHistory(true);
    try {
      const res = await api.getReferralRewardsPointHistory({
        campaign_id: campId ?? undefined,
        limit: 50,
      });
      if (res?.success && res?.data) {
        setHistoryItems(res.data.items || []);
      }
    } catch {
      /* silent */
    } finally {
      setLoadingHistory(false);
    }
  };

  const loadRules = async (campId?: number | null) => {
    setLoadingRules(true);
    try {
      const res = await api.getReferralRewardsCampaignRules(campId ?? selectedCampaignId);
      if (res?.success && res?.data) {
        setRulesData(res.data);
      }
    } catch {
      /* silent */
    } finally {
      setLoadingRules(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      const scope = lbFilter === 'all_time' ? 'all_time' : 'campaign';
      loadLeaderboard(scope, selectedCampaignId, lbSearch);
      if (lbFilter === 'performance') {
        loadPointHistory();
      }
    } else if (activeTab === 'network') {
      loadMyReferrals(referralFilter);
      loadPointHistory();
    } else if (activeTab === 'rules') {
      loadRules(selectedCampaignId);
    }
  }, [activeTab, lbFilter, selectedCampaignId]);

  useEffect(() => {
    if (activeTab === 'network') {
      loadMyReferrals(referralFilter);
    }
  }, [referralFilter]);

  const referralCode = overview?.referral_info?.referral_code || String(currentUser.id || 'EDATA');
  const referralLink = overview?.referral_info?.referral_link || `https://edata.com.ng/join?ref=${encodeURIComponent(referralCode)}`;

  const copyText = async (text: string, type: 'code' | 'link') => {
    let copied = false;
    if (Capacitor.isNativePlatform()) {
      try {
        await Clipboard.write({ string: text });
        copied = true;
      } catch {
        // Fall back to browser clipboard APIs below
      }
    }
    if (!copied && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        // Fall back to execCommand below
      }
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.top = '-9999px';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        el.setSelectionRange(0, text.length);
        copied = document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      toast.error('Unable to copy automatically. Please copy manually.');
      return;
    }

    if (type === 'code') {
      setCopiedCode(true);
      toast.success('Referral code copied!');
      setTimeout(() => setCopiedCode(false), 2200);
    } else {
      setCopiedLink(true);
      toast.success('Referral link copied!');
      setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const shareMessage = `Join me on eData for cheap data, airtime & instant bills! Use my referral code ${referralCode} or register here: ${referralLink}`;

  const handleWhatsAppShare = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareMessage)}`, '_blank', 'noopener,noreferrer');
  };

  const handleSmsShare = () => {
    window.location.href = `sms:?body=${encodeURIComponent(shareMessage)}`;
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join eData & Win Rewards',
          text: shareMessage,
          url: referralLink,
        });
        return;
      } catch {
        return;
      }
    }
    copyText(referralLink, 'link');
  };

  const campaign = overview?.campaign || null;
  const campaignsList = overview?.campaigns || [];
  const rewards = overview?.rewards || [];
  const myCampStats = overview?.my_campaign_stats || null;
  const myAllTime = overview?.my_all_time_stats;
  const refInfo = overview?.referral_info;

  const entries = leaderboardData?.entries || [];
  const topThreeEntries = useMemo(() => {
    if (lbSearch.trim() !== '') return [];
    return entries.filter((e) => (e.rank ?? 99) <= 3).slice(0, 3);
  }, [entries, lbSearch]);
  const restEntries = useMemo(() => {
    if (lbSearch.trim() !== '') return entries;
    return entries.filter((e) => (e.rank ?? 99) > 3);
  }, [entries, lbSearch]);

  const myEntry = leaderboardData?.my_entry;
  const showStickyMyRank =
    activeTab === 'leaderboard' &&
    lbFilter !== 'performance' &&
    myEntry &&
    (myEntry.rank === null || myEntry.rank > 10 || !entries.some((e) => Number(e.user_id) === Number(myEntry.user_id)));

  const handleCampaignChange = (newId: number) => {
    setSelectedCampaignId(newId);
    loadOverview(newId);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col max-w-lg mx-auto w-full pb-36 font-display">
      {/* ── Sticky Header ── */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-2xl border-b border-slate-800 px-4 py-3 flex items-center justify-between shadow-md safe-top">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="p-2 hover:bg-slate-800 rounded-2xl text-slate-400 hover:text-white transition-all active:scale-95 cursor-pointer shrink-0"
            aria-label="Back"
          >
            <ChevronLeft className="w-4.5 h-4.5" />
          </button>
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black text-white truncate">Referral &amp; Rewards</h1>
            <p className="text-[10.5px] text-slate-400 font-medium truncate">
              {campaign ? campaign.name : 'Invite, Earn Points & Win Prizes'}
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            loadOverview(selectedCampaignId);
            if (activeTab === 'leaderboard') loadLeaderboard(lbFilter === 'all_time' ? 'all_time' : 'campaign', selectedCampaignId);
            if (activeTab === 'network') { loadMyReferrals(); loadPointHistory(); }
            if (activeTab === 'rules') loadRules(selectedCampaignId);
          }}
          disabled={loadingOverview || loadingLb}
          className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl border border-slate-700/60 transition-all active:scale-95 cursor-pointer shrink-0"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loadingOverview || loadingLb ? 'animate-spin text-sky-400' : ''}`} />
        </button>
      </header>

      {/* ── Sub-navigation Pills ── */}
      <div className="px-4 pt-3">
        <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-800/80 border border-slate-700/70 rounded-2xl">
          {[
            { id: 'overview', label: 'Home', icon: Trophy },
            { id: 'leaderboard', label: 'Ranks', icon: Crown },
            { id: 'network', label: 'My Network', icon: Users },
            { id: 'rules', label: 'Rules', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as MainTab)}
                className={`py-2 px-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Campaign Selector Strip (if multiple campaigns) ── */}
      {campaignsList.length > 1 && (activeTab === 'overview' || activeTab === 'leaderboard' || activeTab === 'rules') && (
        <div className="px-4 pt-2.5">
          <select
            value={selectedCampaignId || ''}
            onChange={(e) => handleCampaignChange(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl bg-slate-800/90 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {campaignsList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.status_label})
              </option>
            ))}
          </select>
        </div>
      )}

      <main className="flex-1 px-4 pt-3 space-y-4">
        {/* ════════════════════════════════════════════════════════════════
            TAB 1: OVERVIEW HOMEPAGE (3.1)
           ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <>
            {/* Hero Campaign & Points Card */}
            <div className="hero-wallet-card bg-gradient-to-br from-sky-600 via-sky-700 to-indigo-800 text-white p-4.5 rounded-3xl shadow-xl border border-sky-400/30 space-y-3 relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />

              {campaign?.banner_url && (
                <div className="rounded-2xl overflow-hidden border border-white/20 max-h-32">
                  <img src={campaign.banner_url} alt={campaign.name} className="w-full h-32 object-cover" />
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white/20 border border-white/25 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {campaign ? campaign.status_label : 'All-Time Programme'}
                </span>
                {campaign && (
                  <span className="px-2.5 py-1 rounded-full bg-sky-950/70 border border-white/20 text-[10.5px] font-bold flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3" />
                    {campaign.is_running ? formatCountdown(campaign.seconds_remaining) : campaign.status_label}
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-lg font-black leading-tight">
                  {campaign ? campaign.name : 'eData Referral Champions'}
                </h2>
                <p className="text-xs text-sky-100 mt-1 leading-relaxed">
                  {campaign?.description || 'Invite friends to eData, earn points on every activation & transaction, and climb the leaderboard!'}
                </p>
              </div>

              {campaign && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-sky-100">
                    <span>{formatDateShort(campaign.start_date)}</span>
                    <span>{campaign.progress_percent}% elapsed</span>
                    <span>{formatDateShort(campaign.end_date)}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-sky-950/60 overflow-hidden border border-white/20">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(4, campaign.progress_percent))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Points + Rank Summary Pills */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 rounded-2xl bg-sky-950/70 border border-white/20">
                  <span className="text-[9.5px] uppercase tracking-wider text-sky-200 block font-bold">
                    {campaign ? 'Campaign Pts' : 'Total Points'}
                  </span>
                  <span className="text-lg font-black font-mono">
                    {campaign ? (myCampStats?.total_points ?? 0) : (myAllTime?.total_points ?? 0)}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-sky-950/70 border border-white/20">
                  <span className="text-[9.5px] uppercase tracking-wider text-sky-200 block font-bold">
                    Rank
                  </span>
                  <span className="text-lg font-black font-mono">
                    {campaign
                      ? (myCampStats?.current_rank ? `#${myCampStats.current_rank}` : '—')
                      : (myAllTime?.current_rank ? `#${myAllTime.current_rank}` : '—')}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-sky-950/70 border border-white/20">
                  <span className="text-[9.5px] uppercase tracking-wider text-sky-200 block font-bold">
                    All-Time Pts
                  </span>
                  <span className="text-lg font-black font-mono">
                    {myAllTime?.total_points ?? 0}
                  </span>
                </div>
              </div>

              {myCampStats?.is_disqualified && (
                <div className="p-2.5 rounded-xl bg-rose-600/90 border border-white/30 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Disqualified: {myCampStats.disqualified_reason || 'Policy violation'}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyText(referralLink, 'link')}
                  className="py-2.5 px-3 rounded-2xl bg-white text-sky-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-transform cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Link Copied' : 'Copy Invite Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="py-2.5 px-3 rounded-2xl bg-white/20 border border-white/30 text-white font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                >
                  <OfficialWhatsApp className="w-4 h-4" />
                  <span>Invite Friends</span>
                </button>
              </div>
            </div>

            {/* 4 Key Activity KPIs */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3.5 flex items-center gap-3 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Direct Referrals</span>
                  <span className="text-lg font-black text-white font-mono">
                    {campaign ? (myCampStats?.direct_referrals_count ?? 0) : (refInfo?.total_direct_referrals ?? 0)}
                  </span>
                </div>
              </div>

              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3.5 flex items-center gap-3 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Referral Txns</span>
                  <span className="text-lg font-black text-white font-mono">
                    {campaign ? (myCampStats?.qualifying_transactions_count ?? 0) : (refInfo?.qualified_transactions ?? 0)}
                  </span>
                </div>
              </div>

              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3.5 flex items-center gap-3 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Indirect Referrals</span>
                  <span className="text-lg font-black text-white font-mono">
                    {campaign ? (myCampStats?.indirect_referrals_count ?? 0) : (refInfo?.total_indirect_referrals ?? 0)}
                  </span>
                </div>
              </div>

              <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3.5 flex items-center gap-3 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Lifetime Points</span>
                  <span className="text-lg font-black text-white font-mono">
                    {myAllTime?.total_points ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Available Campaign Rewards & Prizes */}
            {rewards.length > 0 && (
              <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-3 shadow-md">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-amber-400" />
                    Available Campaign Prizes
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('rules')}
                    className="text-xs font-bold text-sky-400 cursor-pointer"
                  >
                    Rules →
                  </button>
                </div>

                <div className="space-y-2.5">
                  {rewards.map((rw) => {
                    const isFirst = rw.rank_position === 1;
                    const isSecond = rw.rank_position === 2;
                    const badgeStyle = isFirst
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      : isSecond
                      ? 'bg-slate-500/20 text-slate-300 border-slate-500/40'
                      : 'bg-orange-500/20 text-orange-400 border-orange-500/40';
                    return (
                      <div
                        key={rw.rank_position}
                        className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/70 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${badgeStyle}`}>
                            {isFirst ? <Crown className="w-5 h-5" /> : <Medal className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-black uppercase text-sky-400">{rw.position_label}</span>
                              {rw.is_my_win && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-black">YOU WON!</span>
                              )}
                            </div>
                            <h4 className="text-xs font-black text-white truncate">{rw.reward_name}</h4>
                            {rw.description && (
                              <p className="text-[10.5px] text-slate-400 truncate">{rw.description}</p>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-emerald-400 font-mono block">{rw.display_value}</span>
                          {rw.min_points_required > 0 && (
                            <span className="text-[9.5px] text-slate-400">Min {rw.min_points_required} pts</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* How Points Work (3-Level Structure) */}
            <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-2.5 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-sky-400" />
                  How Points Are Earned
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('rules')}
                  className="text-xs font-bold text-sky-400 cursor-pointer"
                >
                  Full Rules →
                </button>
              </div>

              {[
                {
                  level: 'Level 1 • Direct Referral',
                  desc: 'Friend downloads the app, registers with your link & becomes active.',
                  pts: campaign?.points_direct_referral ?? 2,
                },
                {
                  level: 'Level 2 • Transaction Activation',
                  desc: `Friend funds wallet & completes a qualifying tx (min ₦${(campaign?.min_qualifying_tx_amount ?? 100).toLocaleString()}).`,
                  pts: campaign?.points_qualifying_transaction ?? 2,
                },
                {
                  level: 'Level 3 • Network Growth',
                  desc: 'Your referred friend invites a new user who joins & becomes active.',
                  pts: campaign?.points_indirect_referral ?? 1,
                },
              ].map((step, i) => (
                <div key={i} className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-xs font-black text-white">{step.level}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{step.desc}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 font-black text-xs font-mono shrink-0">
                    +{step.pts} pt{step.pts === 1 ? '' : 's'}
                  </span>
                </div>
              ))}
            </section>

            {/* Top 3 Leaderboard Preview */}
            <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  Current Top Leaders
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('leaderboard')}
                  className="text-xs font-bold text-sky-400 flex items-center gap-1 cursor-pointer"
                >
                  Full Leaderboard <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {(overview?.top_three_preview || []).length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Be the first to refer a friend and claim #1 on the leaderboard!
                </p>
              ) : (
                <div className="space-y-2">
                  {overview?.top_three_preview.map((entry) => (
                    <div
                      key={entry.user_id}
                      className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 text-center font-black text-xs font-mono text-amber-400">
                          #{entry.rank}
                        </span>
                        <AvatarBadge avatarUrl={entry.avatar_url} initials={entry.initials} sizeClass="w-9 h-9 text-xs" />
                        <div className="min-w-0">
                          <p className="text-xs font-black text-white truncate">{entry.display_name}</p>
                          <p className="text-[10px] text-slate-400">
                            {entry.successful_referrals} direct • {entry.qualifying_transactions_count} tx
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-black font-mono shrink-0">
                        {entry.total_points} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quick Link to Cash Commission Wallet & Payouts */}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('referral')}
                className="w-full p-4 rounded-3xl bg-slate-800/90 border border-slate-700/80 hover:border-sky-500/40 flex items-center justify-between gap-3 transition-all active:scale-[0.99] cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                    <WalletIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white">Affiliate Cash Commissions &amp; Bank Payouts</h4>
                    <p className="text-[10.5px] text-slate-400">View your cash commission balance and withdraw to your bank</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-sky-400 shrink-0" />
              </button>
            )}
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB 2: INTERACTIVE LEADERBOARD (3.3)
           ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'leaderboard' && (
          <>
            {/* Scope Filter Pills */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-800/90 border border-slate-700/70 rounded-2xl">
              {[
                { id: 'campaign', label: 'Campaign' },
                { id: 'all_time', label: 'All-Time' },
                { id: 'performance', label: 'My Performance' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLbFilter(f.id as LeaderboardFilter)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                    lbFilter === f.id
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {lbFilter === 'performance' ? (
              /* My Referral Performance View */
              <div className="space-y-3">
                <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">My Ranking Summary</h3>
                    <span className="text-[10.5px] font-bold text-sky-400">{campaign?.name || 'All-Time'}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Campaign Rank</span>
                      <span className="text-2xl font-black text-sky-400 font-mono">
                        {myCampStats?.current_rank ? `#${myCampStats.current_rank}` : 'Unranked'}
                      </span>
                      <span className="text-[10.5px] text-slate-400 block mt-0.5">
                        {myCampStats?.total_points ?? 0} pts ({myCampStats?.total_participants ?? 0} ranked)
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">All-Time Rank</span>
                      <span className="text-2xl font-black text-amber-400 font-mono">
                        {myAllTime?.current_rank ? `#${myAllTime.current_rank}` : 'Unranked'}
                      </span>
                      <span className="text-[10.5px] text-slate-400 block mt-0.5">
                        {myAllTime?.total_points ?? 0} lifetime pts
                      </span>
                    </div>
                  </div>

                  {myCampStats?.points_to_top_3 !== null && myCampStats?.points_to_top_3 !== undefined && myCampStats.points_to_top_3 > 0 && (
                    <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-xs text-sky-300 flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>
                        Earn <strong>{myCampStats.points_to_top_3} more point{myCampStats.points_to_top_3 === 1 ? '' : 's'}</strong> to break into the Top 3 Prize Zone!
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60">
                      <span className="text-sm font-black text-white font-mono block">{refInfo?.total_direct_referrals ?? 0}</span>
                      <span className="text-[9.5px] text-slate-400">Direct Invites</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60">
                      <span className="text-sm font-black text-emerald-400 font-mono block">{refInfo?.qualified_transactions ?? 0}</span>
                      <span className="text-[9.5px] text-slate-400">Qualified Txns</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-700/60">
                      <span className="text-sm font-black text-indigo-400 font-mono block">{refInfo?.total_indirect_referrals ?? 0}</span>
                      <span className="text-[9.5px] text-slate-400">Network Growth</span>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-2.5 shadow-md">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Recent Point Activity</h3>
                    <button
                      type="button"
                      onClick={() => { setActiveTab('network'); setNetworkSubTab('history'); }}
                      className="text-xs font-bold text-sky-400 cursor-pointer"
                    >
                      All History →
                    </button>
                  </div>
                  {historyItems.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No point transactions yet.</p>
                  ) : (
                    historyItems.slice(0, 8).map((item) => (
                      <div key={item.id} className="p-2.5 rounded-2xl bg-slate-900/60 border border-slate-700/60 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{item.description}</p>
                          <p className="text-[10px] text-slate-400">{item.event_label} • {formatDateShort(item.created_at)}</p>
                        </div>
                        <span className={`text-xs font-black font-mono shrink-0 ${item.points >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {item.points > 0 ? `+${item.points}` : item.points}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              /* Campaign or All-Time Rankings */
              <>
                {lbFilter === 'campaign' && leaderboardData?.campaign && (
                  <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-white">{leaderboardData.campaign.name}</span>
                      <span className="text-[10.5px] font-bold text-sky-400">
                        {leaderboardData.is_snapshot ? 'Final Snapshot' : formatCountdown(leaderboardData.campaign.seconds_remaining)}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                      <div className="h-full bg-sky-500 rounded-full" style={{ width: `${leaderboardData.campaign.progress_percent}%` }} />
                    </div>
                  </div>
                )}

                {/* Search Box */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadLeaderboard(lbFilter === 'all_time' ? 'all_time' : 'campaign', selectedCampaignId, lbSearch);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={lbSearch}
                      onChange={(e) => setLbSearch(e.target.value)}
                      placeholder="Search participant or code..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800/90 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Go
                  </button>
                </form>

                {/* Top 3 Visual Podium */}
                {topThreeEntries.length > 0 && (
                  <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 pt-5 shadow-lg">
                    <div className="grid grid-cols-3 gap-2 items-end">
                      {[1, 0, 2].map((slotIdx) => {
                        const p = topThreeEntries.find((e) => e.rank === slotIdx + 1);
                        if (!p) return <div key={slotIdx} />;
                        const isFirst = p.rank === 1;
                        const isSecond = p.rank === 2;
                        const ring = isFirst
                          ? 'border-amber-400'
                          : isSecond
                          ? 'border-slate-300'
                          : 'border-orange-400';
                        const pedestalBg = isFirst
                          ? 'bg-amber-500/20 border-amber-500/40 pt-5 pb-3'
                          : isSecond
                          ? 'bg-slate-900/60 border-slate-700/70 pt-3 pb-2.5'
                          : 'bg-orange-500/15 border-orange-500/35 pt-2.5 pb-2';
                        const rankBadgeColor = isFirst
                          ? 'bg-amber-400 text-slate-950'
                          : isSecond
                          ? 'bg-slate-300 text-slate-950'
                          : 'bg-orange-400 text-slate-950';

                        return (
                          <div key={p.user_id} className="flex flex-col items-center text-center">
                            <div className="relative mb-2">
                              {isFirst && (
                                <Crown className="w-5 h-5 text-amber-400 mx-auto -mb-1 drop-shadow" />
                              )}
                              <AvatarBadge
                                avatarUrl={p.avatar_url}
                                initials={p.initials}
                                sizeClass={isFirst ? 'w-14 h-14 text-sm' : 'w-11 h-11 text-xs'}
                                ringClass={ring}
                              />
                              <span
                                className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9.5px] font-black shadow ${rankBadgeColor}`}
                              >
                                #{p.rank}
                              </span>
                            </div>

                            <div className={`w-full rounded-2xl border px-1.5 ${pedestalBg}`}>
                              <p className="text-[11px] font-black text-white truncate">
                                {p.display_name}
                              </p>
                              <p className="text-xs font-black text-sky-400 font-mono mt-0.5">
                                {p.total_points} pts
                              </p>
                              <p className="text-[9.5px] text-slate-400">
                                {p.successful_referrals} ref{p.successful_referrals === 1 ? '' : 's'}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Remaining Ranked List */}
                <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl overflow-hidden shadow-md">
                  {entries.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <Trophy className="w-8 h-8 text-slate-500 mx-auto" />
                      <p className="text-xs font-bold text-slate-300">No ranked participants yet</p>
                      <p className="text-[11px] text-slate-400">Invite friends with your link to take the #1 spot!</p>
                    </div>
                  ) : restEntries.length === 0 && topThreeEntries.length > 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-3">Showing all ranked leaders above.</p>
                  ) : (
                    <div className="divide-y divide-slate-700/60">
                      {restEntries.map((row) => {
                        const isMe = Number(row.user_id) === Number(currentUser.id);
                        return (
                          <div
                            key={row.user_id}
                            className={`px-4 py-3 flex items-center justify-between gap-3 ${
                              isMe ? 'bg-sky-500/15' : ''
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-7 text-center font-black text-xs font-mono text-slate-400">
                                #{row.rank ?? '—'}
                              </span>
                              <AvatarBadge avatarUrl={row.avatar_url} initials={row.initials} sizeClass="w-9 h-9 text-xs" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-black text-white truncate">{row.display_name}</p>
                                  {isMe && (
                                    <span className="px-1.5 py-0.5 rounded bg-sky-500 text-white text-[9px] font-black">YOU</span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-400">
                                  {row.successful_referrals} referrals • {row.qualifying_transactions_count} qualifying tx
                                </p>
                              </div>
                            </div>

                            <span className="px-2.5 py-1 rounded-xl bg-slate-900/70 border border-slate-700 text-sky-400 font-black text-xs font-mono shrink-0">
                              {row.total_points} pts
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB 3: MY REFERRAL LINK, NETWORK & POINT HISTORY (3.2)
           ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'network' && (
          <>
            {/* Referral Link & Share Card */}
            <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-3.5 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Your Unique Referral Tools</h3>
                <span className="text-[10.5px] font-bold text-sky-400 font-mono">
                  {networkSummary.total_direct} Direct • {networkSummary.total_indirect} Indirect
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Referral Code</span>
                  <span className="text-base font-black font-mono tracking-wider text-sky-400">{referralCode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(referralCode, 'code')}
                  className="px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-300 truncate flex-1">{referralLink}</span>
                <button
                  type="button"
                  onClick={() => copyText(referralLink, 'link')}
                  className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="py-2.5 px-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                >
                  <OfficialWhatsApp className="w-4 h-4" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={handleSmsShare}
                  className="py-2.5 px-2 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-slate-700 text-white text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>SMS</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="py-2.5 px-2 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                >
                  <OfficialShareNodes className="w-3.5 h-3.5" />
                  <span>More</span>
                </button>
              </div>
            </section>

            {/* Funnel Summary */}
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'Invited', value: networkSummary.total_direct },
                { label: 'App Active', value: networkSummary.app_activated_count },
                { label: 'Funded', value: networkSummary.wallet_funded_count },
                { label: 'Tx Done', value: networkSummary.qualified_tx_count },
              ].map((st) => (
                <div key={st.label} className="bg-slate-800/90 border border-slate-700/70 rounded-2xl p-2.5">
                  <span className="text-sm font-black text-white font-mono block">{st.value}</span>
                  <span className="text-[9.5px] font-bold text-slate-400">{st.label}</span>
                </div>
              ))}
            </div>

            {/* Sub-Tabs: Referred Users vs Point History */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-800/90 border border-slate-700/70 rounded-2xl">
              <button
                type="button"
                onClick={() => setNetworkSubTab('users')}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  networkSubTab === 'users' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Referred Users
              </button>
              <button
                type="button"
                onClick={() => setNetworkSubTab('history')}
                className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  networkSubTab === 'history' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Point History
              </button>
            </div>

            {networkSubTab === 'users' ? (
              <div className="space-y-3">
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'direct', label: 'Direct' },
                    { id: 'indirect', label: 'Indirect' },
                    { id: 'qualified', label: 'Qualified' },
                    { id: 'pending', label: 'Pending' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReferralFilter(f.id as any)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border cursor-pointer ${
                        referralFilter === f.id
                          ? 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {loadingNetwork ? (
                  <p className="text-xs text-slate-400 text-center py-6">Loading referral network...</p>
                ) : networkItems.length === 0 ? (
                  <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-8 text-center space-y-2">
                    <Users className="w-8 h-8 text-slate-500 mx-auto" />
                    <p className="text-xs font-bold text-slate-300">No referrals in this filter yet</p>
                    <p className="text-[11px] text-slate-400">Share your referral link above to invite friends.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {networkItems.map((u) => (
                      <div key={u.id} className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarBadge avatarUrl={u.avatar_url} initials={u.initials} sizeClass="w-9 h-9 text-xs" />
                            <div className="min-w-0">
                              <p className="text-xs font-black text-white truncate">{u.display_name}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {u.masked_email || u.masked_phone} • {formatDateShort(u.registered_at)}
                              </p>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 font-black text-xs font-mono shrink-0">
                            +{u.points_earned} pts
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                          <span className="text-[10px] font-bold text-slate-400">{u.generation_label}</span>
                          <div className="flex items-center gap-1">
                            {[
                              { label: 'App Active', ok: u.app_activated },
                              { label: 'Funded', ok: u.wallet_funded },
                              { label: 'Tx Done', ok: u.has_qualifying_tx },
                            ].map((m) => (
                              <span
                                key={m.label}
                                className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold border ${
                                  m.ok
                                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                    : 'bg-slate-900/60 text-slate-500 border-slate-700/60'
                                }`}
                              >
                                {m.ok ? '✓ ' : ''}{m.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Point Transaction History */
              <div className="space-y-2.5">
                {loadingHistory ? (
                  <p className="text-xs text-slate-400 text-center py-6">Loading point history...</p>
                ) : historyItems.length === 0 ? (
                  <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-8 text-center space-y-2">
                    <History className="w-8 h-8 text-slate-500 mx-auto" />
                    <p className="text-xs font-bold text-slate-300">No point transactions yet</p>
                  </div>
                ) : (
                  historyItems.map((h) => (
                    <div key={h.id} className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-black text-white">{h.event_label}</span>
                          <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-slate-900/70 text-slate-400">{h.campaign_name}</span>
                        </div>
                        <p className="text-[11px] text-slate-300">{h.description}</p>
                        {h.reason && <p className="text-[10px] text-amber-400">{h.reason}</p>}
                        <p className="text-[10px] text-slate-500">{formatDateShort(h.created_at)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`text-sm font-black font-mono ${h.points >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {h.points > 0 ? `+${h.points}` : h.points}
                        </span>
                        <span className="text-[9.5px] text-slate-400 block">pts</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            TAB 4: CAMPAIGN RULES & REGULATIONS (3.4)
           ════════════════════════════════════════════════════════════════ */}
        {activeTab === 'rules' && (
          <div className="space-y-3">
            {loadingRules && !rulesData ? (
              <p className="text-xs text-slate-400 text-center py-6">Loading campaign rules...</p>
            ) : (
              <>
                <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-3 shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-white">
                      {rulesData?.campaign?.name || 'Referral & Rewards Rules'}
                    </h3>
                    {rulesData?.campaign && (
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 text-[10px] font-black">
                        {rulesData.campaign.status_label}
                      </span>
                    )}
                  </div>
                  {rulesData?.campaign && (
                    <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      {formatDateShort(rulesData.campaign.start_date)} — {formatDateShort(rulesData.campaign.end_date)}
                    </p>
                  )}
                  <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-400">Campaign Objectives</span>
                    <p className="text-xs text-slate-300 leading-relaxed">{rulesData?.objectives}</p>
                  </div>
                </section>

                <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-2.5 shadow-md">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Point Allocation Rules</h4>
                  {(rulesData?.point_allocation_rules || []).map((rule, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-white">{rule.level}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{rule.description}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 font-black text-xs font-mono shrink-0">
                        +{rule.points} pts
                      </span>
                    </div>
                  ))}
                </section>

                {(rulesData?.rewards || []).length > 0 && (
                  <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-2.5 shadow-md">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Prizes &amp; Reward Descriptions</h4>
                    {rulesData?.rewards.map((rw) => (
                      <div key={rw.rank_position} className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-amber-400">{rw.position_label}: {rw.reward_name}</span>
                          <span className="text-xs font-black text-emerald-400 font-mono">{rw.display_value}</span>
                        </div>
                        {rw.description && <p className="text-[11px] text-slate-300">{rw.description}</p>}
                        {(rw.min_points_required > 0 || rw.min_direct_referrals_required > 0) && (
                          <p className="text-[10px] text-slate-400">
                            Requires min {rw.min_points_required} points &amp; {rw.min_direct_referrals_required} direct referral(s).
                          </p>
                        )}
                      </div>
                    ))}
                  </section>
                )}

                <section className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-4 space-y-3 shadow-md">
                  {[
                    { title: 'Eligibility Requirements', body: rulesData?.eligibility_criteria },
                    { title: 'Winner Selection & Tie-Breaking Criteria', body: rulesData?.winner_selection_criteria },
                    { title: 'Disqualification Conditions', body: rulesData?.disqualification_conditions },
                    { title: 'Reward Distribution Conditions', body: rulesData?.reward_distribution_conditions },
                    ...(rulesData?.rules_and_regulations ? [{ title: 'Additional Rules & Terms', body: rulesData.rules_and_regulations }] : []),
                  ].map((sec, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 space-y-1">
                      <h5 className="text-[10.5px] font-black uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {sec.title}
                      </h5>
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{sec.body}</p>
                    </div>
                  ))}
                </section>
              </>
            )}
          </div>
        )}
      </main>

      {/* ── Sticky "My Position" Bar when viewing Leaderboard outside Top rows ── */}
      {showStickyMyRank && myEntry && (
        <div className="fixed bottom-[5.25rem] left-4 right-4 max-w-lg mx-auto z-40">
          <div className="bg-sky-600 text-white rounded-2xl px-4 py-2.5 shadow-2xl border border-sky-400/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2 py-0.5 rounded-lg bg-white/20 text-xs font-black font-mono shrink-0">
                {myEntry.rank ? `#${myEntry.rank}` : 'Unranked'}
              </span>
              <AvatarBadge avatarUrl={myEntry.avatar_url} initials={myEntry.initials} sizeClass="w-8 h-8 text-[11px]" ringClass="border-white/50" />
              <div className="min-w-0">
                <p className="text-xs font-black truncate">Your Position ({myEntry.display_name})</p>
                <p className="text-[10px] text-sky-100">
                  {myEntry.successful_referrals} referrals • {myEntry.qualifying_transactions_count} tx
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-sky-950/35 border border-white/30 text-white font-black text-xs font-mono shrink-0">
              {myEntry.total_points} pts
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
