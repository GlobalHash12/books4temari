import React, { useEffect, useState } from 'react';
import { Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TELEGRAM_CHANNEL_URL } from '../config/adsConfig';
import { triggerGentleMonetagInApp } from '../services/adService';

export const FloatingPromoBanner: React.FC = () => {
  const { language, activeReaderBook } = useApp();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    void triggerGentleMonetagInApp();
  }, []);

  if (dismissed || activeReaderBook) return null;

  const label =
    language === 'am'
      ? 'ነፃ ሞዴል ፈተናዎችን ለማግኘት @Books4Temari ይቀላቀሉ'
      : language === 'om'
      ? 'Qormaata bilisaa argachuuf @Books4Temari seeni'
      : 'Join @Books4Temari for free exam updates';

  const cta =
    language === 'am' ? 'ይቀላቀሉ' : language === 'om' ? 'Seeni' : 'Join';

  return (
    <div className="fixed bottom-[64px] left-0 right-0 z-30 px-3 pointer-events-none">
      <div className="max-w-md mx-auto pointer-events-auto bg-slate-900/95 backdrop-blur-md border border-sky-500/40 rounded-2xl px-3 py-2 shadow-xl shadow-black/40 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center shrink-0">
          <Send className="w-4 h-4" />
        </div>
        <a
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 min-w-0 text-[11px] sm:text-xs font-semibold text-slate-100 hover:text-sky-300 transition truncate"
        >
          {label}
        </a>
        <a
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-[11px] px-2.5 py-1.5 rounded-lg transition active:scale-95"
        >
          {cta}
        </a>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss banner"
          className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
