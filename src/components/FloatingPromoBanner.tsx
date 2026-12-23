import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  TELEGRAM_BOT_HANDLE,
  TELEGRAM_BOT_URL,
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
} from '../config/adsConfig';
import { safeGetItem, safeSetItem } from '../services/safeLocalStorage';

const PROMO_DISMISSED_KEY = 'books4temari_promo_dismissed_session';

function openTelegramLink(url: string): void {
  try {
    const tg = typeof window !== 'undefined' ? (window as any).Telegram?.WebApp : null;
    if (tg && typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(url);
      return;
    }
  } catch {
    // Fallback below
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export const FloatingPromoBanner: React.FC = () => {
  const { language, activeReaderBook } = useApp();
  const [dismissed, setDismissed] = useState<boolean>(
    () => safeGetItem(PROMO_DISMISSED_KEY) === '1'
  );

  // Hide while inside the full-screen reader or once dismissed
  if (dismissed || activeReaderBook) return null;

  const isAm = language === 'am';
  const isOm = language === 'om';

  const handleDismiss = () => {
    setDismissed(true);
    safeSetItem(PROMO_DISMISSED_KEY, '1');
  };

  return (
    <div className="fixed bottom-16 left-3 right-3 z-30 max-w-2xl mx-auto pointer-events-auto">
      <div className="bg-slate-900/95 backdrop-blur-md border border-sky-500/35 rounded-2xl px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/35 flex items-center justify-center shrink-0">
            <Send className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold text-white truncate">
              {isAm
                ? `ነፃ መጻሕፍት እና የፈተና ማስታወሻዎች`
                : isOm
                ? `Kitaabota fi Qormaata Bilisaa`
                : `Free Guides & Exam Updates`}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-sky-300 font-semibold truncate">
              <button
                type="button"
                onClick={() => openTelegramLink(TELEGRAM_CHANNEL_URL)}
                className="hover:underline cursor-pointer"
              >
                {TELEGRAM_CHANNEL_HANDLE}
              </button>
              <span className="text-slate-600">•</span>
              <button
                type="button"
                onClick={() => openTelegramLink(TELEGRAM_BOT_URL)}
                className="hover:underline cursor-pointer"
              >
                {TELEGRAM_BOT_HANDLE}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => openTelegramLink(TELEGRAM_CHANNEL_URL)}
            className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold px-2.5 py-1.5 rounded-lg text-[10px] transition cursor-pointer active:scale-95 whitespace-nowrap"
          >
            {isAm ? 'ተቀላቀል' : isOm ? 'Makami' : 'Join'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
