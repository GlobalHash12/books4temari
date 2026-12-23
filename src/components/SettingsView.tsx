import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AcademicStream, GradeLevel, Language } from '../types';
import { GRADES, STREAMS } from '../data/curriculum';
import { clearAllIndexedDbCache } from '../services/indexedDbCache';
import {
  TELEGRAM_BOT_HANDLE,
  TELEGRAM_BOT_URL,
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
} from '../config/adsConfig';
import {
  Globe,
  Send,
  Database,
  Trash2,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

function openTelegramLink(url: string): void {
  try {
    const tg = typeof window !== 'undefined' ? (window as any).Telegram?.WebApp : null;
    if (tg && typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink(url);
      return;
    }
  } catch {
    // Fallback
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export const SettingsView: React.FC = () => {
  const {
    language,
    setLanguage,
    profile,
    setProfileGrade,
    setProfileStream,
    reloadCatalog,
    books,
  } = useApp();

  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [isClearingCache, setIsClearingCache] = useState(false);

  const displayName =
    profile.name && profile.name !== 'Reader'
      ? profile.name
      : isAmharic
      ? 'ተማሪ'
      : isOromoo
      ? 'Barataa'
      : 'Reader';

  const handleClearCache = async () => {
    setIsClearingCache(true);
    setCacheMessage(null);
    try {
      await clearAllIndexedDbCache();
      await reloadCatalog();
      setCacheMessage(
        isAmharic
          ? '✅ የተቀመጠው ካሽ ጸድቶ ካታሎጉ ታድሷል።'
          : isOromoo
          ? '✅ Kuusaan duraanii qulqullaa’ee haaromfameera.'
          : 'Offline cache cleared and catalog refreshed.'
      );
    } finally {
      setIsClearingCache(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-xl mx-auto">
      {/* Telegram Student Identity Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-emerald-600 text-slate-950 font-black text-xl flex items-center justify-center shadow-lg shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-lg font-black text-white truncate">
              {displayName}
            </h2>
            <div className="text-xs text-slate-400 flex items-center gap-2 mt-1 flex-wrap">
              {profile.telegramUsername && (
                <span className="text-sky-400 font-mono font-semibold">
                  {profile.telegramUsername}
                </span>
              )}
              {profile.telegramId && (
                <span className="text-slate-500 font-mono text-[11px]">
                  ID: {profile.telegramId}
                </span>
              )}
              {!profile.telegramUsername && !profile.telegramId && (
                <span>
                  {isAmharic
                    ? 'ነፃ የተማሪ መለያ'
                    : isOromoo
                    ? 'Eenyummaa Barataa Bilisaa'
                    : 'Free Reader Profile'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Preferred Grade & Stream */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              {isAmharic ? 'ክፍል' : isOromoo ? 'Kutaa' : 'Grade Level'}
            </label>
            <select
              value={profile.grade}
              onChange={(e) => setProfileGrade(Number(e.target.value) as GradeLevel)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
            >
              {GRADES.map((g) => (
                <option key={g.level} value={g.level}>
                  {isAmharic ? g.labelAm : isOromoo ? `Kutaa ${g.level}` : g.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              {isAmharic ? 'የጥናት ዘርፍ' : isOromoo ? 'Damee' : 'Stream'}
            </label>
            <select
              value={profile.stream}
              onChange={(e) => setProfileStream(e.target.value as AcademicStream)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500"
            >
              {STREAMS.map((s) => (
                <option key={s.key} value={s.key}>
                  {isAmharic
                    ? s.labelAm
                    : isOromoo
                    ? s.key === 'natural'
                      ? 'Saayinsii Uumamaa'
                      : 'Saayinsii Hawaasaa'
                    : s.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* App Language */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
        <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Globe className="w-4 h-4 text-emerald-400" />
          <span>{isAmharic ? 'የመተግበሪያ ቋንቋ' : isOromoo ? 'Afaan Appii' : 'App Language'}</span>
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { code: 'am', label: 'አማርኛ' },
              { code: 'en', label: 'English' },
              { code: 'om', label: 'Afaan Oromoo' },
            ] as { code: Language; label: string }[]
          ).map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setLanguage(item.code)}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                language === item.code
                  ? 'bg-emerald-600 border-emerald-400 text-white shadow-md'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Offline IndexedDB Cache */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Database className="w-4 h-4 text-amber-400" />
            <span>
              {isAmharic
                ? 'የመስመር ውጭ ካሽ (IndexedDB)'
                : isOromoo
                ? 'Kuusaa Offline (IndexedDB)'
                : 'Local Storage Cache'}
            </span>
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            {books.length} {isAmharic ? 'መጻሕፍት' : 'guides'}
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          {isAmharic
            ? 'የተከፈቱ መጻሕፍት እና የፈተና ጥያቄዎች ዳታ ለመቆጠብ በስልክዎ IndexedDB ላይ ይቀመጣሉ።'
            : isOromoo
            ? 'Kitaabonni fi gaaffileen dubbifaman daataa qusachuuf bilbila kee keessatti kuufamu.'
            : 'Loaded chapters and quiz banks are cached in IndexedDB for instant reloading and low data usage.'}
        </p>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => void reloadCatalog()}
            className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold py-2.5 px-3 rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {isAmharic ? 'ካታሎግ አድስ' : isOromoo ? 'Kuusaa Haaromsi' : 'Refresh Catalog'}
            </span>
          </button>

          <button
            type="button"
            disabled={isClearingCache}
            onClick={() => void handleClearCache()}
            className="flex-1 bg-slate-950 hover:bg-rose-950/40 text-slate-300 hover:text-rose-300 border border-slate-800 hover:border-rose-500/40 font-bold py-2.5 px-3 rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>
              {isClearingCache
                ? isAmharic
                  ? 'በማጽዳት ላይ...'
                  : 'Clearing...'
                : isAmharic
                ? 'ካሽ አጽዳ'
                : isOromoo
                ? 'Kuusaa Qulqulleessi'
                : 'Clear Cache'}
            </span>
          </button>
        </div>

        {cacheMessage && (
          <div className="text-xs font-semibold text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 px-3 py-2 rounded-xl flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{cacheMessage}</span>
          </div>
        )}
      </div>

      {/* Official Telegram Community */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
        <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Send className="w-4 h-4 text-sky-400" />
          <span>
            {isAmharic
              ? 'የቴሌግራም ቻናል እና ቦት'
              : isOromoo
              ? 'Chaanaalii fi Bootii Telegram'
              : 'Official Telegram'}
          </span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => openTelegramLink(TELEGRAM_CHANNEL_URL)}
            className="bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-bold py-2.5 px-3 rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{TELEGRAM_CHANNEL_HANDLE}</span>
          </button>

          <button
            type="button"
            onClick={() => openTelegramLink(TELEGRAM_BOT_URL)}
            className="bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold py-2.5 px-3 rounded-xl text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5 text-amber-400" />
            <span>{TELEGRAM_BOT_HANDLE}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
