import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Globe, BookOpen } from 'lucide-react';
import { BulkZipGitHubModal } from './BulkZipGitHubModal';

export const TelegramHeader: React.FC = () => {
  const { language, toggleLanguage, setCurrentTab, telegramIdentity } = useApp();
  const isAmharic = language === 'am';

  const [isZipModalOpen, setIsZipModalOpen] = useState(false);
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);

  const handleLogoTap = () => {
    setCurrentTab('store');
    const now = Date.now();
    if (now - lastTapRef.current < 700) {
      tapCountRef.current += 1;
      if (tapCountRef.current >= 3) {
        tapCountRef.current = 0;
        lastTapRef.current = 0;
        setIsZipModalOpen(true);
        return;
      }
    } else {
      tapCountRef.current = 1;
    }
    lastTapRef.current = now;
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleLogoTap}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left active:scale-[0.99] transition-transform"
            aria-label={
              language === 'am'
                ? 'መጻሕፍት ለተማሪ'
                : language === 'om'
                ? 'Kitaabota Barattootaa'
                : 'Books4Temari'
            }
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-emerald-600 to-emerald-800 flex items-center justify-center shadow-lg shadow-emerald-950/40 shrink-0 border border-amber-400/30">
              <BookOpen className="w-5 h-5 text-amber-100" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="font-extrabold text-base sm:text-lg text-slate-100 tracking-tight truncate">
                  {language === 'am'
                    ? 'መጻሕፍት ለተማሪ'
                    : language === 'om'
                    ? 'Kitaabota Barattootaa'
                    : 'Books4Temari'}
                </h1>
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                  6 - 12
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate font-normal">
                {isAmharic
                  ? '100% ነፃ የኢትዮጵያ ዲጂታል ቤተ-መጽሐፍት'
                  : language === 'om'
                  ? 'Mana Kitaabaa Dijitaalaa Bilisaa Itoophiyaa'
                  : '100% Free Ethiopian Digital Library'}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentTab('settings')}
              className="hidden sm:flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer max-w-[160px] truncate active:scale-95 shadow-sm"
              title={isAmharic ? 'ቅንብሮች' : 'Settings'}
            >
              <span className="text-amber-400 shrink-0">👤</span>
              <span className="truncate">{telegramIdentity.displayName}</span>
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className="flex items-center gap-1 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-600/40 text-emerald-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shadow-sm active:scale-95 whitespace-nowrap"
              aria-label="Switch Language"
              title="Switch Language (አማርኛ / English / Afaan Oromoo)"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {language === 'am' ? '🇪🇹 አማርኛ' : language === 'en' ? '🇬🇧 English' : '🌳 Oromoo'}
              </span>
            </button>
          </div>
        </div>
      </header>
      <BulkZipGitHubModal isOpen={isZipModalOpen} onClose={() => setIsZipModalOpen(false)} />
    </>
  );
};
