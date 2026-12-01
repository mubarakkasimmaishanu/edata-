import React, { useEffect } from 'react';
import { X, Check, ExternalLink, Bell, Sparkles, Zap } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa6';
import { useTheme } from '../context/ThemeContext';
import { useBackHandler } from '../utils/backHandler';

const OfficialWhatsApp = ({ className = 'w-6 h-6' }: { className?: string }) => {
  const Icon = FaWhatsapp as any;
  return <Icon className={className} />;
};

interface WhatsAppChannelModalProps {
  isOpen: boolean;
  channelUrl: string;
  triggerEvent?: 'transaction' | 'wallet_funding' | null;
  onJoin: () => void;
  onAlreadyJoined: () => void;
  onDismiss: () => void;
}

export default function WhatsAppChannelModal({
  isOpen,
  channelUrl,
  triggerEvent,
  onJoin,
  onAlreadyJoined,
  onDismiss,
}: WhatsAppChannelModalProps) {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useBackHandler(isOpen, () => {
    onDismiss();
  });

  if (!isOpen) return null;

  const eyebrowLabel =
    triggerEvent === 'wallet_funding'
      ? 'Wallet Funded • Official Channel'
      : triggerEvent === 'transaction'
      ? 'Transaction Complete • Official Channel'
      : 'Official eData Community';

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center p-4 sm:p-6 font-display"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-channel-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-md animate-backdrop-in"
        onClick={onDismiss}
      />

      {/* Modal Card */}
      <div
        className={`relative w-full max-w-[380px] rounded-3xl overflow-hidden animate-modal-in border shadow-2xl ${
          isLight
            ? 'bg-white border-slate-200 shadow-slate-900/25'
            : 'bg-slate-950 border-slate-800 shadow-black/80'
        }`}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close banner"
          className={`absolute top-3 right-3 z-20 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all active:scale-90 cursor-pointer ${
            isLight
              ? 'bg-white/90 border border-slate-200 text-slate-600 hover:bg-white hover:text-slate-900'
              : 'bg-slate-900/75 border border-white/20 text-white/90 hover:text-white hover:bg-slate-900'
          }`}
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {/* Emerald WhatsApp Gradient Header */}
        <div
          className="relative px-5 pt-6 pb-5 text-center bg-emerald-600"
          style={{
            background: 'linear-gradient(135deg, #075E54 0%, #128C7E 55%, #25D366 100%)',
            color: '#ffffff',
          }}
        >
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center mx-auto mb-3 shadow-lg">
            <OfficialWhatsApp className="w-9 h-9 text-white" />
          </div>

          <span
            className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 mb-2"
            style={{ color: '#ffffff' }}
          >
            {eyebrowLabel}
          </span>

          <h3
            id="whatsapp-channel-modal-title"
            className="text-lg font-black leading-tight"
            style={{ color: '#ffffff' }}
          >
            Join Our Official WhatsApp Channel
          </h3>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p
            className={`text-[13px] leading-relaxed font-medium text-center ${
              isLight ? 'text-slate-600' : 'text-slate-300'
            }`}
          >
            Stay connected with eData for instant promos, cheaper bundle alerts, and real-time service updates.
          </p>

          {/* Benefits List */}
          <div
            className={`rounded-2xl p-3.5 space-y-2.5 border text-xs ${
              isLight
                ? 'bg-emerald-50/75 border-emerald-200/80 text-slate-700'
                : 'bg-emerald-500/10 border-emerald-500/20 text-slate-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold">Flash data promos &amp; wholesale price drops</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold">Instant network &amp; service status alerts</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="font-semibold">Early access to new eData features &amp; tips</span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onJoin}
              data-channel-url={channelUrl}
              className="w-full py-3.5 px-4 rounded-2xl text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25 transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
              style={{
                background: 'linear-gradient(90deg, #128C7E 0%, #25D366 100%)',
                color: '#ffffff',
              }}
            >
              <OfficialWhatsApp className="w-4 h-4 text-white" />
              <span>Join WhatsApp Channel</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>

            <button
              type="button"
              onClick={onAlreadyJoined}
              className={`w-full py-3 px-4 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer border flex items-center justify-center gap-1.5 ${
                isLight
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
              }`}
            >
              <Check className="w-4 h-4" strokeWidth={2.5} />
              <span>I&apos;ve Already Joined</span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className={`w-full py-2.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${
                isLight
                  ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
