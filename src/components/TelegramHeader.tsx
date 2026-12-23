import React from 'react';
import { useApp } from '../context/AppContext';
import { Globe, BookOpen } from 'lucide-react';

export const TelegramHeader: React.FC = () => {
  const { language, toggleLanguage, setCurrentTab, profile } = useApp();

  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  const identityLabel =
    profile.telegramUsername ||
    (profile.name && profile.name !== 'Reader'
      ? profile.name
      : isAmharic
      ? 'ተማሪ'
      : isOromoo
      ? 'Barataa'
      : 'Reader');

  return (
    <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 shadow-md">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
        {/* Brand identity */}
        <button
          type="button"
          onClick={() => setCurrentTab('store')}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer select-none active:scale-[0.99] transition-transform text-left"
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
              <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                6 - 12
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate font-normal">
              {isAmharic
                ? 'ነፃ የኢትዮጵያ ዲጂታል መጻሕፍት ፖርታል'
                : isOromoo
                ? 'Kuusaa Kitaabota Barnootaa Bilisaa'
                : 'Free Ethiopian Digital Library'}
            </p>
          </div>
        </button>

        {/* Right action controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentTab('settings')}
            className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer max-w-[120px] sm:max-w-[170px] truncate active:scale-95 shadow-sm"
            title={isAmharic ? 'መገለጫ' : isOromoo ? 'Eenyummaa' : 'Profile'}
          >
            <span className="text-amber-400 shrink-0">👤</span>
            <span className="truncate">{identityLabel}</span>
          </button>

          {/* Dynamic 3-Language Switcher (አማ -> EN -> OM) */}
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center gap-1 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-600/40 text-emerald-300 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shadow-sm active:scale-95 whitespace-nowrap"
            aria-label="Switch Language"
            title="Switch Language (አማርኛ / English / Afaan Oromoo)"
          >
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {language === 'am' ? 'አማርኛ' : language === 'en' ? 'English' : 'Oromoo'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
