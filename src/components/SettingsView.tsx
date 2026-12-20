import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { GRADES, STREAMS } from '../data/curriculum';
import { TELEGRAM_CHANNEL_URL } from '../config/adsConfig';
import { clearBooks4TemariCache, listCachedBookIds } from '../services/indexedDbCache';
import {
  User,
  Globe,
  HardDrive,
  Send,
  Trash2,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { GradeLevel } from '../types';

export const SettingsView: React.FC = () => {
  const {
    language,
    setLanguage,
    preferredGrade,
    setPreferredGrade,
    preferredStream,
    setPreferredStream,
    telegramIdentity,
    reloadCatalog,
  } = useApp();

  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  const [cachedCount, setCachedCount] = useState(0);
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);

  useEffect(() => {
    void listCachedBookIds().then((ids) => setCachedCount(ids.length));
  }, []);

  const handleClearCache = async () => {
    await clearBooks4TemariCache();
    setCachedCount(0);
    await reloadCatalog();
    setCacheNotice(
      isAmharic
        ? 'የመሣሪያው መሸጎጫ (cache) በተሳካ ሁኔታ ጸድቷል።'
        : isOromoo
        ? 'Kuusaan yeroo qulqullaa’eera.'
        : 'Offline book cache cleared.'
    );
    setTimeout(() => setCacheNotice(null), 3500);
  };

  return (
    <div className="space-y-5 max-w-xl mx-auto">
      {/* Reader Identity (No registration or phone required) */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-emerald-600 text-slate-950 font-black text-lg flex items-center justify-center shadow-lg shrink-0">
          <User className="w-6 h-6 text-slate-950" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-black text-white truncate">
            {telegramIdentity.displayName}
          </h2>
          <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
            {telegramIdentity.username && (
              <span className="text-sky-400 font-mono font-semibold">
                {telegramIdentity.username}
              </span>
            )}
            <span className="text-emerald-400 font-semibold">
              {isAmharic ? '100% ነፃ አንባቢ' : '100% Free Access'}
            </span>
          </div>
        </div>
      </div>

      {/* Language Preference */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Globe className="w-4 h-4 text-emerald-400" />
          <span>{isAmharic ? 'የመተግበሪያ ቋንቋ' : isOromoo ? 'Afaan' : 'App Language'}</span>
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { code: 'am', label: '🇪🇹 አማርኛ' },
              { code: 'en', label: '🇬🇧 English' },
              { code: 'om', label: '🌳 Oromoo' },
            ] as const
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

      {/* Default Grade & Stream */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-amber-400" />
          <span>{isAmharic ? 'ነባሪ ክፍል እና ዘርፍ' : 'Default Grade & Stream'}</span>
        </h3>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {GRADES.map((g) => (
            <button
              key={g.level}
              type="button"
              onClick={() => setPreferredGrade(g.level as GradeLevel)}
              className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                preferredGrade === g.level
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {g.level}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {STREAMS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setPreferredStream(s.key)}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                preferredStream === s.key
                  ? 'bg-indigo-600 border-indigo-400 text-white'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {isAmharic ? s.labelAm : s.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Offline Cache Management */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-sky-400" />
            <span>{isAmharic ? 'የመሣሪያ መሸጎጫ (IndexedDB)' : 'Offline Book Cache'}</span>
          </h3>
          <span className="text-[11px] font-bold text-slate-400">
            {cachedCount} {isAmharic ? 'መጻሕፍት' : 'saved'}
          </span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          {isAmharic
            ? 'የከፈቷቸው መጻሕፍት በፍጥነት እንዲከፈቱ በመሣሪያዎ ላይ ይቀመጣሉ።'
            : 'Opened language packs are cached locally in IndexedDB (books4temari_cache) for fast repeat reading.'}
        </p>

        {cacheNotice && (
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-700/50 rounded-xl px-3 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{cacheNotice}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleClearCache}
          className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-500/40 text-xs font-bold text-slate-300 hover:text-rose-300 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{isAmharic ? 'መሸጎጫውን አጽዳ' : 'Clear Cached Books'}</span>
        </button>
      </div>

      {/* Telegram Channel */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <Send className="w-4 h-4 text-sky-400" />
          <span>{isAmharic ? 'ኦፊሴላዊ የቴሌግራም ቻናል' : 'Official Telegram Channel'}</span>
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          {isAmharic
            ? 'አዳዲስ መጻሕፍትና ሞዴል ፈተናዎችን ለማግኘት @Books4Temari ይቀላቀሉ።'
            : 'Follow @Books4Temari for new curriculum guides and exam preparation drops.'}
        </p>
        <a
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs sm:text-sm transition active:scale-95"
        >
          <Send className="w-4 h-4" />
          <span>@Books4Temari</span>
        </a>
      </div>
    </div>
  );
};
