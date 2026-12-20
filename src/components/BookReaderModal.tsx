import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Chapter, LanguageCode } from '../types';
import {
  getBookSubject,
  getBookTitle,
  getChapterContent,
  getChapterTitle,
  getMultilingualText,
} from '../utils/bookHelpers';
import { loadBookLanguageChapters } from '../services/storage';
import {
  formatRemainingMinutes,
  getChapterUnlockExpiresAt,
  isChapterUnlocked,
  showRewardedAdForUnlock,
  unlockChapterPair,
} from '../services/adService';
import { safeGetItem, safeSetItem } from '../services/safeLocalStorage';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Coffee,
  Menu,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Target,
  Loader2,
  Lock,
  WifiOff,
  PlayCircle,
  Clock,
  ShieldAlert,
} from 'lucide-react';

type ReaderTheme = 'dark' | 'cream' | 'light';

const MIN_ZOOM = 80;
const MAX_ZOOM = 170;
const ZOOM_STEP = 10;
const DEFAULT_ZOOM = 100;
const READER_ZOOM_KEY = 'ewket_reader_zoom';
const READER_THEME_KEY = 'ewket_reader_theme';

export const BookReaderModal: React.FC = () => {
  const { activeReaderBook, closeReader, language, telegramIdentity } = useApp();

  const [activeLang, setActiveLang] = useState<LanguageCode>(language || 'am');
  const [effectiveLang, setEffectiveLang] = useState<LanguageCode>(language || 'am');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Quiz state
  const [userAnswers, setUserAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [tierFilter, setTierFilter] = useState<'all' | 'Tier 1' | 'Tier 2' | 'Tier 3'>('all');

  // Ad unlock state
  const [unlockVersion, setUnlockVersion] = useState(0);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [fallbackCountdown, setFallbackCountdown] = useState<number | null>(null);
  const [offlineUnlockError, setOfflineUnlockError] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());

  // Zoom (80% - 170%) & Theme (Dark / Coffee / Light)
  const [zoomPercent, setZoomPercent] = useState<number>(() => {
    const saved = Number(safeGetItem(READER_ZOOM_KEY));
    if (Number.isFinite(saved) && saved >= MIN_ZOOM && saved <= MAX_ZOOM) {
      return Math.round(saved / ZOOM_STEP) * ZOOM_STEP;
    }
    return DEFAULT_ZOOM;
  });

  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(() => {
    const saved = safeGetItem(READER_THEME_KEY);
    return saved === 'dark' || saved === 'cream' || saved === 'light' ? saved : 'cream';
  });

  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isBlackedOut, setIsBlackedOut] = useState(false);

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const quizSectionRef = useRef<HTMLDivElement>(null);

  // Reset reader state when opening a new book
  useEffect(() => {
    if (activeReaderBook) {
      const initialLang = activeReaderBook.availableLanguages.includes(language)
        ? language
        : activeReaderBook.availableLanguages[0] || 'en';
      setActiveLang(initialLang);
      setEffectiveLang(initialLang);
      setChapters([]);
      setCurrentChapterIdx(0);
      setUserAnswers({});
      setTierFilter('all');
      setLoadError(null);
      setOfflineUnlockError(false);
      setFallbackCountdown(null);
      setIsTocOpen(false);
      setNowTs(Date.now());
    }
  }, [activeReaderBook?.id]);

  // Periodically tick `nowTs` every 30s so 60-minute unlocks re-lock automatically
  useEffect(() => {
    if (!activeReaderBook) return;
    const interval = window.setInterval(() => {
      setNowTs(Date.now());
    }, 30000);
    return () => window.clearInterval(interval);
  }, [activeReaderBook?.id]);

  // Load ONLY `/books/<bookId>/<lang>.json` (cached in IndexedDB `books4temari_cache`)
  useEffect(() => {
    if (!activeReaderBook) return;
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    void loadBookLanguageChapters(activeReaderBook, activeLang)
      .then((res) => {
        if (!cancelled) {
          setChapters(res.chapters);
          setEffectiveLang(res.lang);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Failed to load book language pack:', err);
          setLoadError(
            err?.message || 'Unable to load this book. Please check your connection and try again.'
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeReaderBook?.id, activeLang, reloadTick]);

  useEffect(() => {
    safeSetItem(READER_ZOOM_KEY, String(zoomPercent));
  }, [zoomPercent]);

  useEffect(() => {
    safeSetItem(READER_THEME_KEY, readerTheme);
  }, [readerTheme]);

  // Basic anti-capture protection listeners
  useEffect(() => {
    if (!activeReaderBook) return;
    const onBlur = () => setIsBlackedOut(true);
    const onFocus = () => setTimeout(() => setIsBlackedOut(false), 400);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        setIsBlackedOut(true);
        setTimeout(() => setIsBlackedOut(false), 2500);
      } else if ((e.ctrlKey || e.metaKey) && ['p', 's', 'c'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    const onContext = (e: MouseEvent) => e.preventDefault();
    const onCopy = (e: ClipboardEvent) => e.preventDefault();

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('contextmenu', onContext);
    window.addEventListener('copy', onCopy);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('contextmenu', onContext);
      window.removeEventListener('copy', onCopy);
    };
  }, [activeReaderBook]);

  if (!activeReaderBook) return null;

  const isAmharic = effectiveLang === 'am';
  const currentChapter: Chapter | undefined = chapters[currentChapterIdx] || chapters[0];
  const currentChapterNumber = currentChapter?.chapterNumber || currentChapterIdx + 1;

  // Read unlockVersion so React refreshes lock checks immediately after unlocking
  void unlockVersion;
  const isUnlockedHere = isChapterUnlocked(activeReaderBook.id, currentChapterNumber, nowTs);
  const currentExpiresAt = getChapterUnlockExpiresAt(
    activeReaderBook.id,
    currentChapterNumber,
    nowTs
  );
  const isLocked = currentChapter ? !isUnlockedHere : false;
  const requiredEvenCh =
    currentChapterNumber <= 1
      ? 2
      : currentChapterNumber % 2 === 0
      ? currentChapterNumber
      : currentChapterNumber - 1;

  const chapterQuiz = currentChapter?.quiz || [];
  const hasTiers = chapterQuiz.some((q) => Boolean(q.tier));
  const displayedQuiz =
    tierFilter === 'all' ? chapterQuiz : chapterQuiz.filter((q) => q.tier === tierFilter);
  const answeredCount = Object.keys(userAnswers).length;

  const handleSelectChapter = (idx: number) => {
    setCurrentChapterIdx(idx);
    setUserAnswers({});
    setTierFilter('all');
    setOfflineUnlockError(false);
    setFallbackCountdown(null);
    setIsTocOpen(false);
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWatchAdToUnlock = async () => {
    if (isUnlocking) return;
    setOfflineUnlockError(false);
    setFallbackCountdown(null);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setOfflineUnlockError(true);
      return;
    }

    setIsUnlocking(true);
    try {
      const result = await showRewardedAdForUnlock((secondsLeft) => {
        setFallbackCountdown(secondsLeft);
      });
      if (result.unlocked) {
        unlockChapterPair(activeReaderBook.id, currentChapterNumber);
        setNowTs(Date.now());
        setUnlockVersion((v) => v + 1);
      } else if (result.reason === 'offline') {
        setOfflineUnlockError(true);
      }
    } finally {
      setIsUnlocking(false);
      setFallbackCountdown(null);
    }
  };

  const handleSelectOption = (questionId: number, selectedOption: 'A' | 'B' | 'C' | 'D') => {
    if (userAnswers[questionId]) return;
    setUserAnswers((prev) => ({ ...prev, [questionId]: selectedOption }));
  };

  const getScore = () =>
    chapterQuiz.reduce(
      (score, q) => (userAnswers[q.id] === q.correctAnswer ? score + 1 : score),
      0
    );

  const themeStyles = {
    dark: {
      wrapper: 'bg-[#0b0f19] text-slate-200',
      header: 'bg-[#101726]/95 border-slate-800 text-slate-100',
      subBar: 'bg-[#0e1422] border-slate-800',
      headerTitle: 'text-white',
      footer: 'bg-[#101726]/95 border-slate-800 text-slate-100',
      footerBtn: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700',
      chapterNum: 'text-amber-400',
      chapterTitle: 'text-white border-slate-800/80',
      prose: 'text-slate-200',
      controlsBg: 'bg-slate-800/80 border-slate-700',
      controlBtn: 'text-slate-300 hover:text-white',
      zoomDock: 'bg-[#0e1422]/95 border-slate-800',
      zoomPill: 'bg-slate-800/90 border-slate-700 text-slate-100 shadow-sm',
      zoomBtn: 'text-slate-200 hover:bg-slate-700 disabled:opacity-35',
      zoomBadge: 'text-slate-300 hover:bg-slate-700/80',
      zoomBadgeActive: 'text-amber-400 bg-amber-500/15',
      watermarkColor: '#cbd5e1',
      quizBanner: 'bg-slate-900 border-slate-800 text-slate-100',
      quizCard: 'bg-slate-900/90 border-slate-800 text-slate-100',
      optionDefault: 'bg-slate-800/70 hover:bg-slate-800 border-slate-700/80 text-slate-200',
      optionDimmed: 'bg-slate-950/60 border-slate-800/60 text-slate-500 opacity-65',
      optionBadge: 'bg-slate-700 text-slate-200',
      explanationBg: 'bg-slate-800/75 border-slate-700 text-slate-200',
      mutedText: 'text-slate-400',
      chipActive: 'bg-indigo-600/25 border-indigo-500 text-indigo-300 font-bold',
      chipIdle: 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200',
    },
    cream: {
      wrapper: 'bg-[#fbf0d9] text-[#3d2e1e]',
      header: 'bg-[#f4ecd8]/95 border-[#e2d4bd] text-[#3d2e1e]',
      subBar: 'bg-[#efe4cb] border-[#e2d4bd]',
      headerTitle: 'text-[#2b1f13]',
      footer: 'bg-[#f4ecd8]/95 border-[#e2d4bd] text-[#3d2e1e]',
      footerBtn: 'bg-[#ebdcb9] hover:bg-[#dfcfa7] text-[#3d2e1e] border-[#d8c599]',
      chapterNum: 'text-[#8c6b3f]',
      chapterTitle: 'text-[#2b1f13] border-[#e2d4bd]',
      prose: 'text-[#3d2e1e]',
      controlsBg: 'bg-[#ebdcb9]/80 border-[#d8c599]',
      controlBtn: 'text-[#5a4228] hover:text-[#2b1f13]',
      zoomDock: 'bg-[#efe4cb]/95 border-[#e2d4bd]',
      zoomPill: 'bg-[#fbf0d9] border-[#d8c599] text-[#2b1f13] shadow-sm',
      zoomBtn: 'text-[#3d2e1e] hover:bg-[#ebdcb9] disabled:opacity-35',
      zoomBadge: 'text-[#5a4228] hover:bg-[#ebdcb9]',
      zoomBadgeActive: 'text-[#8c6b3f] bg-[#ebdcb9]/90',
      watermarkColor: '#5c4024',
      quizBanner: 'bg-[#f4e7ca] border-[#d8c599] text-[#2b1f13]',
      quizCard: 'bg-[#f7ebd2] border-[#dfd0ae] text-[#2b1f13]',
      optionDefault: 'bg-[#efe1c2] hover:bg-[#e7d6b0] border-[#d8c599] text-[#3d2e1e]',
      optionDimmed: 'bg-[#f3e6ca] border-[#e4d5b3] text-[#8a755b] opacity-70',
      optionBadge: 'bg-[#d8c599] text-[#2b1f13]',
      explanationBg: 'bg-[#efe1c2] border-[#cbb586] text-[#3d2e1e]',
      mutedText: 'text-[#6e5538]',
      chipActive: 'bg-[#8c6b3f] border-[#6e512c] text-white font-bold',
      chipIdle: 'bg-[#ebdcb9]/70 border-[#d8c599] text-[#5a4228]',
    },
    light: {
      wrapper: 'bg-[#ffffff] text-slate-900',
      header: 'bg-slate-50/95 border-slate-200 text-slate-900',
      subBar: 'bg-slate-100/90 border-slate-200',
      headerTitle: 'text-slate-950',
      footer: 'bg-slate-50/95 border-slate-200 text-slate-900',
      footerBtn: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300',
      chapterNum: 'text-amber-700',
      chapterTitle: 'text-slate-950 border-slate-200',
      prose: 'text-slate-900',
      controlsBg: 'bg-slate-100 border-slate-200',
      controlBtn: 'text-slate-700 hover:text-black',
      zoomDock: 'bg-slate-100/95 border-slate-200',
      zoomPill: 'bg-white border-slate-300 text-slate-900 shadow-sm',
      zoomBtn: 'text-slate-800 hover:bg-slate-100 disabled:opacity-35',
      zoomBadge: 'text-slate-700 hover:bg-slate-100',
      zoomBadgeActive: 'text-indigo-600 bg-indigo-50',
      watermarkColor: '#334155',
      quizBanner: 'bg-slate-50 border-slate-200 text-slate-900',
      quizCard: 'bg-white border-slate-200 text-slate-900 shadow-sm',
      optionDefault: 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800',
      optionDimmed: 'bg-slate-50 border-slate-200 text-slate-400 opacity-70',
      optionBadge: 'bg-slate-200 text-slate-800',
      explanationBg: 'bg-slate-50 border-slate-200 text-slate-800',
      mutedText: 'text-slate-500',
      chipActive: 'bg-indigo-600 border-indigo-600 text-white font-bold',
      chipIdle: 'bg-white border-slate-200 text-slate-600',
    },
  }[readerTheme];

  // Strict Anti-Piracy Watermark (~0.16 opacity across Dark, Coffee, and Light themes)
  const watermarkPhrase = `መጻሕፍት ለተማሪ • @Books4Temari_Bot • ${telegramIdentity.watermarkLabel}`;
  const chapterPrefix =
    effectiveLang === 'en' ? 'Chapter' : effectiveLang === 'om' ? 'Boqonnaa' : 'ምዕራፍ';
  const readingBody = getChapterContent(currentChapter, effectiveLang);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${themeStyles.wrapper} drm-protected transition-colors duration-200 select-none`}
    >
      {/* Header */}
      <header
        className={`shrink-0 border-b px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 shadow-sm z-30 ${themeStyles.header}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsTocOpen((prev) => !prev)}
            className={`p-2 rounded-xl transition cursor-pointer border ${themeStyles.footerBtn}`}
            title={isAmharic ? 'የምዕራፎች ማውጫ' : 'Table of Contents'}
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className={`text-[10px] sm:text-[11px] font-bold truncate ${themeStyles.chapterNum}`}>
              MASTER GUIDE · {activeReaderBook.grade}ኛ · {getBookSubject(activeReaderBook, effectiveLang)}
            </div>
            <h2
              className={`text-xs sm:text-sm font-extrabold truncate max-w-[140px] sm:max-w-xs md:max-w-md ${themeStyles.headerTitle}`}
            >
              {getBookTitle(activeReaderBook, effectiveLang)}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Language switcher strictly honoring availableLanguages */}
          <div className={`flex items-center rounded-xl p-0.5 border ${themeStyles.controlsBg}`}>
            {(
              [
                { code: 'am', short: 'አማ', full: 'አማርኛ' },
                { code: 'en', short: 'EN', full: 'English' },
                { code: 'om', short: 'OM', full: 'Oromoo' },
              ] as const
            )
              .filter((item) => activeReaderBook.availableLanguages.includes(item.code))
              .map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setActiveLang(item.code)}
                  className={`px-2 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
                    effectiveLang === item.code
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : themeStyles.controlBtn
                  }`}
                  title={item.full}
                >
                  <span className="sm:hidden">{item.short}</span>
                  <span className="hidden sm:inline">{item.full}</span>
                </button>
              ))}
          </div>

          {/* Dark / Coffee / Light Theme Controls */}
          <div className={`flex items-center rounded-xl p-0.5 border ${themeStyles.controlsBg}`}>
            <button
              type="button"
              onClick={() => setReaderTheme('dark')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                readerTheme === 'dark' ? 'bg-slate-700 text-amber-400 shadow-sm' : themeStyles.controlBtn
              }`}
              title="Dark"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setReaderTheme('cream')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                readerTheme === 'cream' ? 'bg-[#d8c599] text-[#2b1f13] shadow-sm' : themeStyles.controlBtn
              }`}
              title="Coffee"
            >
              <Coffee className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setReaderTheme('light')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                readerTheme === 'light'
                  ? 'bg-white text-slate-950 shadow-sm border border-slate-300'
                  : themeStyles.controlBtn
              }`}
              title="Light"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={closeReader}
            className="p-1.5 rounded-xl bg-rose-600/10 hover:bg-rose-600 hover:text-white text-rose-500 border border-rose-500/30 transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Chapter Strip */}
      {chapters.length > 0 && (
        <div
          className={`shrink-0 border-b px-3 sm:px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar z-20 ${themeStyles.subBar}`}
        >
          {chapters.map((ch, idx) => {
            const chNum = ch.chapterNumber || idx + 1;
            const locked = !isChapterUnlocked(activeReaderBook.id, chNum, nowTs);
            const qCount = ch.quiz?.length || 0;
            return (
              <button
                key={ch.id || idx}
                type="button"
                onClick={() => handleSelectChapter(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition border cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  currentChapterIdx === idx ? themeStyles.chipActive : themeStyles.chipIdle
                }`}
              >
                {locked && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                <span>
                  {chapterPrefix} {chNum}: {getChapterTitle(ch, effectiveLang)}
                </span>
                {qCount > 0 && (
                  <span className="opacity-75 font-mono tabular-nums text-[10px]">({qCount})</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* TOC Drawer */}
      {isTocOpen && (
        <div className="absolute top-14 left-0 bottom-0 w-72 sm:w-80 bg-slate-900 border-r border-slate-800 shadow-2xl z-40 p-4 overflow-y-auto text-slate-100">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300">
              {isAmharic ? 'የምዕራፎች ማውጫ' : 'Table of Contents'}
            </h3>
            <button
              type="button"
              onClick={() => setIsTocOpen(false)}
              className="text-slate-400 hover:text-white text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="space-y-1.5">
            {chapters.map((ch, idx) => {
              const chNum = ch.chapterNumber || idx + 1;
              const locked = !isChapterUnlocked(activeReaderBook.id, chNum, nowTs);
              const exp = getChapterUnlockExpiresAt(activeReaderBook.id, chNum, nowTs);
              return (
                <button
                  key={ch.id || idx}
                  type="button"
                  onClick={() => handleSelectChapter(idx)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs transition cursor-pointer flex items-start gap-2 border ${
                    idx === currentChapterIdx
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold'
                      : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center shrink-0 text-[10px] font-bold">
                    {chNum}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 flex items-start justify-between gap-1.5">
                      <span>{getChapterTitle(ch, effectiveLang)}</span>
                      {locked && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />}
                    </div>
                    <div className="text-[10px] mt-0.5 flex items-center gap-2 text-slate-400">
                      {chNum === 1 ? (
                        <span className="text-emerald-400 font-semibold">Free</span>
                      ) : exp ? (
                        <span className="text-sky-400 font-semibold">
                          Unlocked · {formatRemainingMinutes(exp, nowTs)}
                        </span>
                      ) : (
                        <span className="text-amber-400">Ad unlock (60m)</span>
                      )}
                      {ch.quiz && ch.quiz.length > 0 && <span>· {ch.quiz.length} Qs</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Anti-capture blackout notice */}
      {isBlackedOut && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-2xl flex items-center justify-center p-6 text-center">
          <div className="bg-rose-950/90 border-2 border-rose-500 rounded-3xl p-6 max-w-sm w-full space-y-3">
            <ShieldAlert className="w-8 h-8 text-rose-400 mx-auto" />
            <h3 className="text-sm sm:text-base font-black text-white">
              {isAmharic
                ? '⚠️ ስክሪን ሻት አልተፈቀደም!'
                : '⚠️ Protected Reading View'}
            </h3>
            <p className="text-xs text-rose-200/80">
              {isAmharic
                ? 'ይህ መጽሐፍ በመጻሕፍት ለተማሪ (@Books4Temari_Bot) ጥበቃ ስር ነው።'
                : 'Content is watermarked for @Books4Temari_Bot readers.'}
            </p>
          </div>
        </div>
      )}

      {/* Reader Body with Persistent 0.16 Opacity Anti-Piracy Watermark */}
      <main
        ref={mainScrollRef}
        className="relative flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-10 md:px-16 max-w-4xl mx-auto w-full"
      >
        <div
          className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0 flex flex-wrap content-start justify-around gap-y-28 gap-x-10 p-8"
          style={{ opacity: 0.16 }}
          aria-hidden="true"
        >
          {Array.from({ length: 64 }).map((_, i) => (
            <div
              key={i}
              className="font-extrabold text-xs sm:text-sm tracking-wider whitespace-nowrap select-none"
              style={{
                transform: 'rotate(-35deg)',
                color: themeStyles.watermarkColor,
              }}
            >
              {watermarkPhrase}
            </div>
          ))}
        </div>

        <div
          className="relative z-10 space-y-8"
          style={{
            filter: isBlackedOut ? 'blur(50px)' : 'none',
            transition: 'filter 0.15s ease-out',
          }}
        >
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
              <p className={`text-xs sm:text-sm font-semibold ${themeStyles.mutedText}`}>
                {isAmharic ? 'መጽሐፉን በመጫን ላይ ነው...' : 'Loading chapters...'}
              </p>
            </div>
          ) : loadError ? (
            <div className="max-w-md mx-auto my-16 p-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-center space-y-3">
              <p className="text-xs sm:text-sm font-bold text-rose-400">{loadError}</p>
              <button
                type="button"
                onClick={() => setReloadTick((t) => t + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAmharic ? 'እንደገና ሞክር' : 'Retry'}</span>
              </button>
            </div>
          ) : isLocked ? (
            <div className="max-w-lg mx-auto my-8 sm:my-12">
              <div
                className={`rounded-3xl border p-6 sm:p-8 shadow-xl text-center space-y-5 ${themeStyles.quizCard}`}
              >
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 flex items-center justify-center mx-auto">
                  {offlineUnlockError ? (
                    <WifiOff className="w-7 h-7 text-rose-400" />
                  ) : (
                    <Lock className="w-7 h-7" />
                  )}
                </div>

                <div className="space-y-2">
                  <div className={`text-xs font-bold uppercase tracking-wider ${themeStyles.chapterNum}`}>
                    {chapterPrefix} {requiredEvenCh} & {requiredEvenCh + 1}
                  </div>
                  <h2 className={`text-lg sm:text-xl font-black leading-snug ${themeStyles.headerTitle}`}>
                    {isAmharic
                      ? `ምዕራፍ ${requiredEvenCh} እና ${requiredEvenCh + 1}ን በነፃ ይክፈቱ`
                      : effectiveLang === 'om'
                      ? `Boqonnaa ${requiredEvenCh} fi ${requiredEvenCh + 1} Bilisaan Bani`
                      : `Unlock Chapters ${requiredEvenCh} & ${requiredEvenCh + 1} Free`}
                  </h2>
                  <p className={`text-xs sm:text-sm leading-relaxed ${themeStyles.mutedText}`}>
                    {offlineUnlockError
                      ? 'ቀጣዩን ምዕራፍ ለመክፈት እባክዎ ኢንተርኔት ያብሩ / Please turn on internet to unlock'
                      : isAmharic
                      ? `1 አጭር ማስታወቂያ በማየት ምዕራፍ ${requiredEvenCh} እና ${requiredEvenCh + 1}ን ለ60 ደቂቃ ይክፈቱ።`
                      : effectiveLang === 'om'
                      ? `Beeksisa gabaabaa 1 ilaaluun Boqonnaa ${requiredEvenCh} fi ${requiredEvenCh + 1} daqiiqaa 60f bani.`
                      : `Watch 1 short ad while online to unlock both Chapter ${requiredEvenCh} and Chapter ${requiredEvenCh + 1} for 60 minutes.`}
                  </p>
                </div>

                {isUnlocking && fallbackCountdown !== null && (
                  <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-1.5">
                    <div className="text-xs font-bold text-indigo-400">
                      {isAmharic
                        ? `በመክፈት ላይ... ${fallbackCountdown} ሰከንድ`
                        : `Unlocking in ${fallbackCountdown}s...`}
                    </div>
                    <div className="w-full h-1.5 bg-slate-800/60 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 transition-all duration-1000"
                        style={{ width: `${((3 - fallbackCountdown) / 3) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={isUnlocking}
                    onClick={() => void handleWatchAdToUnlock()}
                    className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-xs sm:text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2 active:scale-95"
                  >
                    {isUnlocking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>
                          {fallbackCountdown !== null
                            ? `Unlocking (${fallbackCountdown}s)...`
                            : 'Loading ad...'}
                        </span>
                      </>
                    ) : offlineUnlockError ? (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        <span>
                          {isAmharic ? 'እንደገና ሞክር (Retry)' : 'Retry'}
                        </span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-4 h-4" />
                        <span>
                          {isAmharic
                            ? `ማስታወቂያ ይመልከቱ — ምዕራፍ ${requiredEvenCh} እና ${requiredEvenCh + 1} ይክፈቱ`
                            : effectiveLang === 'om'
                            ? `Beeksisa Ilaali — Bani (Daq. 60)`
                            : `Watch Short Ad to Unlock (60 min)`}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectChapter(0)}
                    className={`text-xs font-semibold underline underline-offset-4 cursor-pointer opacity-80 hover:opacity-100 ${themeStyles.mutedText}`}
                  >
                    {isAmharic
                      ? '← ወደ ነፃው ምዕራፍ 1 ተመለስ'
                      : '← Back to Free Chapter 1'}
                  </button>
                </div>
              </div>
            </div>
          ) : currentChapter ? (
            <div
              style={{ fontSize: `${(16 * zoomPercent) / 100}px` }}
              className="space-y-8 min-w-0 break-words transition-[font-size] duration-150"
            >
              {/* Small free/unlock status bar */}
              <div
                className={`rounded-2xl border px-3.5 py-2 flex items-center justify-between gap-2 text-xs ${themeStyles.quizBanner}`}
              >
                <span className="font-bold flex items-center gap-1.5">
                  {currentChapterNumber === 1 ? (
                    isAmharic ? 'ነፃ ምዕራፍ 1' : 'Chapter 1 — Always Free'
                  ) : currentExpiresAt ? (
                    <>
                      <Clock className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        {isAmharic
                          ? `ተከፍቷል — ቀሪ ${formatRemainingMinutes(currentExpiresAt, nowTs)}`
                          : `Unlocked — ${formatRemainingMinutes(currentExpiresAt, nowTs)} remaining`}
                      </span>
                    </>
                  ) : (
                    'Unlocked'
                  )}
                </span>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-500">
                  MASTER GUIDE
                </span>
              </div>

              <article className="space-y-6 text-[1em] leading-relaxed min-w-0">
                <div
                  className={`pb-4 border-b flex flex-col sm:flex-row sm:items-end justify-between gap-3 ${themeStyles.chapterTitle}`}
                >
                  <div className="min-w-0">
                    <span className={`text-[0.75em] font-bold uppercase tracking-widest ${themeStyles.chapterNum}`}>
                      {chapterPrefix} {currentChapterNumber}
                    </span>
                    <h1 className={`text-[1.4em] sm:text-[1.75em] font-black mt-1 leading-tight break-words ${themeStyles.headerTitle}`}>
                      {getChapterTitle(currentChapter, effectiveLang)}
                    </h1>
                    {currentChapter.readingMinutes && (
                      <div className={`text-[0.75em] mt-1 ${themeStyles.mutedText}`}>
                        {currentChapter.readingMinutes}{' '}
                        {effectiveLang === 'en'
                          ? 'min read'
                          : effectiveLang === 'om'
                          ? 'daqiiqaa dubbisaa'
                          : 'ደቂቃ ንባብ'}
                      </div>
                    )}
                  </div>

                  {readingBody.trim() && chapterQuiz.length > 0 && (
                    <button
                      type="button"
                      onClick={() => quizSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                      className="self-start sm:self-auto px-3 py-1.5 rounded-xl text-[0.75em] font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition flex items-center gap-1.5 cursor-pointer shrink-0 shadow-sm"
                    >
                      <Target className="w-[1.15em] h-[1.15em]" />
                      <span>
                        {effectiveLang === 'en'
                          ? `Jump to Quiz (${chapterQuiz.length})`
                          : effectiveLang === 'om'
                          ? `Gara Gaaffilee (${chapterQuiz.length})`
                          : `ወደ ፈተናው (${chapterQuiz.length})`}
                      </span>
                    </button>
                  )}
                </div>

                {readingBody.trim() && (
                  <div className={`whitespace-pre-wrap font-sans space-y-4 text-[1em] ${themeStyles.prose} leading-relaxed break-words`}>
                    {readingBody}
                  </div>
                )}
              </article>

              {/* Interactive Quiz Bank (up to 60 questions, Tier filters, grading, explanations) */}
              {chapterQuiz.length > 0 && (
                <section ref={quizSectionRef} className="pt-6 border-t border-current/15 space-y-5 min-w-0">
                  <div
                    className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm ${themeStyles.quizBanner}`}
                  >
                    <div>
                      <h3 className="text-[1.05em] sm:text-[1.15em] font-extrabold flex items-center gap-2">
                        <Target className="w-[1.2em] h-[1.2em] text-indigo-500 shrink-0" />
                        <span>
                          {effectiveLang === 'en'
                            ? 'Master Exam Bank'
                            : effectiveLang === 'om'
                            ? 'Baankii Gaaffilee Qormaataa'
                            : 'የፈተና ጥያቄዎች ባንክ'}
                        </span>
                      </h3>
                      <p className={`text-[0.75em] mt-0.5 tabular-nums ${themeStyles.mutedText}`}>
                        {answeredCount} / {chapterQuiz.length}{' '}
                        {effectiveLang === 'en'
                          ? 'answered'
                          : effectiveLang === 'om'
                          ? 'deebi’amaniiru'
                          : 'ተመልሰዋል'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto">
                      <div className={`px-3.5 py-1.5 rounded-xl border text-center ${themeStyles.controlsBg}`}>
                        <span className={`text-[0.65em] block font-semibold uppercase tracking-wider ${themeStyles.mutedText}`}>
                          {effectiveLang === 'en' ? 'Score' : effectiveLang === 'om' ? 'Qabxii' : 'ውጤት'}
                        </span>
                        <span className="text-[0.9em] font-black text-emerald-500 font-mono tabular-nums">
                          {getScore()} / {chapterQuiz.length}
                        </span>
                      </div>

                      {answeredCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setUserAnswers({})}
                          className={`p-2.5 rounded-xl border text-[0.75em] font-bold transition cursor-pointer flex items-center gap-1 ${themeStyles.footerBtn}`}
                        >
                          <RotateCcw className="w-[1.1em] h-[1.1em]" />
                          <span className="hidden sm:inline">
                            {isAmharic ? 'እንደገና' : 'Reset'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {hasTiers && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                      {(['all', 'Tier 1', 'Tier 2', 'Tier 3'] as const).map((tier) => {
                        const count =
                          tier === 'all'
                            ? chapterQuiz.length
                            : chapterQuiz.filter((q) => q.tier === tier).length;
                        if (tier !== 'all' && count === 0) return null;
                        return (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => setTierFilter(tier)}
                            className={`px-3 py-1.5 rounded-lg text-[0.75em] border transition cursor-pointer whitespace-nowrap ${
                              tierFilter === tier ? themeStyles.chipActive : themeStyles.chipIdle
                            }`}
                          >
                            {tier === 'all'
                              ? isAmharic
                                ? `ሁሉም (${count})`
                                : `All (${count})`
                              : `${tier} (${count})`}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-4">
                    {displayedQuiz.map((q, qIndex) => {
                      const selected = userAnswers[q.id];
                      const isAnswered = selected !== undefined;
                      const isCorrect = selected === q.correctAnswer;
                      return (
                        <div
                          key={q.id ?? qIndex}
                          className={`border rounded-2xl p-4 sm:p-5 space-y-3.5 ${themeStyles.quizCard}`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[0.75em]">
                            <span className="font-mono font-bold text-indigo-500 tabular-nums">
                              Q{String(q.id || qIndex + 1).padStart(2, '0')}
                            </span>
                            {q.tier && (
                              <span
                                className={`font-bold ${
                                  q.tier === 'Tier 1'
                                    ? 'text-emerald-500'
                                    : q.tier === 'Tier 2'
                                    ? 'text-amber-500'
                                    : 'text-rose-500'
                                }`}
                              >
                                {q.tier}
                              </span>
                            )}
                          </div>

                          <p className="text-[0.95em] sm:text-[1.05em] font-bold leading-snug break-words">
                            {getMultilingualText(q.question, effectiveLang)}
                          </p>

                          <div className="grid grid-cols-1 gap-2 pt-1">
                            {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                              const optText = getMultilingualText(q.options[optKey], effectiveLang);
                              const isThisChosen = selected === optKey;
                              const isThisCorrect = q.correctAnswer === optKey;
                              let btnStyle = themeStyles.optionDefault;
                              let badgeStyle = themeStyles.optionBadge;

                              if (isAnswered) {
                                if (isThisCorrect) {
                                  btnStyle =
                                    'bg-emerald-500/15 border-emerald-500 font-bold ring-1 ring-emerald-500';
                                  badgeStyle = 'bg-emerald-500 text-white';
                                } else if (isThisChosen) {
                                  btnStyle =
                                    'bg-rose-500/15 border-rose-500 font-bold ring-1 ring-rose-500';
                                  badgeStyle = 'bg-rose-500 text-white';
                                } else {
                                  btnStyle = themeStyles.optionDimmed;
                                }
                              }

                              return (
                                <button
                                  key={optKey}
                                  type="button"
                                  disabled={isAnswered}
                                  onClick={() => handleSelectOption(q.id, optKey)}
                                  className={`w-full text-left p-3 rounded-xl border text-[0.85em] sm:text-[0.92em] flex items-start gap-2.5 transition ${
                                    !isAnswered ? 'cursor-pointer' : 'cursor-default'
                                  } ${btnStyle}`}
                                >
                                  <span
                                    className={`w-[1.7em] h-[1.7em] rounded-lg flex items-center justify-center font-bold text-[0.8em] shrink-0 ${badgeStyle}`}
                                  >
                                    {optKey}
                                  </span>
                                  <span className="flex-1 min-w-0 mt-0.5 leading-snug break-words">
                                    {optText}
                                  </span>
                                  {isAnswered && isThisCorrect && (
                                    <CheckCircle2 className="w-[1.15em] h-[1.15em] text-emerald-500 shrink-0 mt-0.5" />
                                  )}
                                  {isAnswered && isThisChosen && !isThisCorrect && (
                                    <XCircle className="w-[1.15em] h-[1.15em] text-rose-500 shrink-0 mt-0.5" />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {isAnswered && (
                            <div
                              className={`mt-2 p-3.5 rounded-xl border text-[0.85em] sm:text-[0.9em] space-y-1.5 ${
                                isCorrect
                                  ? 'bg-emerald-500/10 border-emerald-500/40'
                                  : themeStyles.explanationBg
                              }`}
                            >
                              <div className="font-bold flex items-center gap-1.5 text-emerald-500">
                                <CheckCircle2 className="w-[1.15em] h-[1.15em] shrink-0" />
                                <span>
                                  {effectiveLang === 'en'
                                    ? 'Correct Answer'
                                    : effectiveLang === 'om'
                                    ? 'Deebii Sirrii'
                                    : 'ትክክለኛ መልስ'}
                                  : {q.correctAnswer}
                                </span>
                              </div>
                              <p className="leading-relaxed break-words">
                                <strong className="font-bold">
                                  {effectiveLang === 'en'
                                    ? 'Explanation: '
                                    : effectiveLang === 'om'
                                    ? 'Ibsa: '
                                    : 'ማብራሪያ፦ '}
                                </strong>
                                {getMultilingualText(q.explanation, effectiveLang)}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <div className="text-center py-20 opacity-50">
              {isAmharic ? 'ምዕራፍ አልተገኘም' : 'No chapter available'}
            </div>
          )}
        </div>
      </main>

      {/* A- | 100% | A+ Zoom Dock */}
      <div
        className={`shrink-0 border-t px-3 py-1.5 flex items-center justify-center z-30 ${themeStyles.zoomDock}`}
      >
        <div
          className={`inline-flex items-center gap-0.5 rounded-full p-0.5 border ${themeStyles.zoomPill}`}
          role="group"
          aria-label="Text zoom"
        >
          <button
            type="button"
            onClick={() => setZoomPercent((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
            disabled={zoomPercent <= MIN_ZOOM}
            className={`px-3 py-1 rounded-full text-xs font-black transition cursor-pointer disabled:cursor-not-allowed ${themeStyles.zoomBtn}`}
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => setZoomPercent(DEFAULT_ZOOM)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono tabular-nums transition cursor-pointer min-w-[3.25rem] text-center ${
              zoomPercent === DEFAULT_ZOOM ? themeStyles.zoomBadge : themeStyles.zoomBadgeActive
            }`}
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            onClick={() => setZoomPercent((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
            disabled={zoomPercent >= MAX_ZOOM}
            className={`px-3 py-1 rounded-full text-xs font-black transition cursor-pointer disabled:cursor-not-allowed ${themeStyles.zoomBtn}`}
          >
            A+
          </button>
        </div>
      </div>

      {/* Footer Prev / Next */}
      <footer
        className={`shrink-0 border-t px-4 py-2.5 flex items-center justify-between z-30 ${themeStyles.footer}`}
      >
        <button
          type="button"
          disabled={currentChapterIdx === 0}
          onClick={() => handleSelectChapter(Math.max(0, currentChapterIdx - 1))}
          className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl border disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer ${themeStyles.footerBtn}`}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{isAmharic ? 'ቀዳሚ' : 'Previous'}</span>
        </button>

        <span className="text-xs font-bold opacity-75 font-mono tabular-nums">
          {chapters.length > 0 ? `${currentChapterIdx + 1} / ${chapters.length}` : '0 / 0'}
        </span>

        <button
          type="button"
          disabled={currentChapterIdx >= chapters.length - 1}
          onClick={() => handleSelectChapter(Math.min(chapters.length - 1, currentChapterIdx + 1))}
          className={`flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl border disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer ${themeStyles.footerBtn}`}
        >
          <span>{isAmharic ? 'ቀጣይ' : 'Next'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
