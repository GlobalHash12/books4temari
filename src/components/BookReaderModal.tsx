import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Chapter, LanguageCode, QuizQuestion } from '../types';
import {
  getBookTitle,
  getChapterTitle,
  getChapterContent,
  getMultilingualText,
} from '../utils/bookHelpers';
import {
  loadBookLanguageChapters,
  loadBookQuizzes,
  resolveBookLanguage,
} from '../services/staticBooks';
import {
  attemptRewardedAd,
  formatRemainingTime,
  getChapterUnlockRemainingMs,
  getExamTiersUnlockRemainingMs,
  getRequiredUnlockChapterNumber,
  grantChapterPairUnlock,
  grantExamTiersUnlock,
  isChapterUnlocked,
  isExamTiersUnlocked,
} from '../services/adUnlock';
import {
  TELEGRAM_BOT_HANDLE,
  TELEGRAM_CHANNEL_HANDLE,
} from '../config/adsConfig';
import { safeGetItem, safeSetItem } from '../services/safeLocalStorage';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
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
  PlayCircle,
  WifiOff,
  Clock,
} from 'lucide-react';

type ReaderTheme = 'dark' | 'cream' | 'light';

const MIN_ZOOM = 80;
const MAX_ZOOM = 170;
const ZOOM_STEP = 10;
const DEFAULT_ZOOM = 100;
const READER_ZOOM_STORAGE_KEY = 'ewket_reader_zoom';

type PendingUnlockTarget =
  | { kind: 'chapter_pair'; evenChapterNumber: number }
  | { kind: 'exam_tiers' };

export const BookReaderModal: React.FC = () => {
  const { activeReaderBook, closeReader, language, profile } = useApp();

  const [activeLang, setActiveLang] = useState<LanguageCode>(language || 'am');
  const [effectiveContentLang, setEffectiveContentLang] = useState<LanguageCode>(language || 'am');
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [tierFilter, setTierFilter] = useState<'all' | 'Tier 1' | 'Tier 2' | 'Tier 3'>('all');

  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [quizzesByChapterId, setQuizzesByChapterId] = useState<Record<string, QuizQuestion[]>>({});
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  // Unlock timer tick (re-evaluates 1-hour expiry every 30s)
  const [unlockTick, setUnlockTick] = useState(0);
  const [isUnlockingAd, setIsUnlockingAd] = useState(false);
  const [adNotice, setAdNotice] = useState<{ type: 'offline' | 'info' | 'unlocked'; text: string } | null>(null);

  // 3-second promo countdown fallback (ONLY when navigator.onLine === true)
  const [fallbackModalTarget, setFallbackModalTarget] = useState<PendingUnlockTarget | null>(null);
  const [fallbackCountdown, setFallbackCountdown] = useState(3);

  // Auto-saved Zoom percentage (80% - 170%, step 10%, default 100%)
  const [zoomPercent, setZoomPercent] = useState<number>(() => {
    const savedZoom = safeGetItem(READER_ZOOM_STORAGE_KEY);
    if (savedZoom) {
      const parsed = Number(savedZoom);
      if (Number.isFinite(parsed)) {
        const snapped = Math.round(parsed / ZOOM_STEP) * ZOOM_STEP;
        return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, snapped));
      }
    }
    return DEFAULT_ZOOM;
  });

  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(() => {
    const saved = safeGetItem('ewket_reader_theme');
    if (saved === 'dark' || saved === 'cream' || saved === 'light') return saved;
    return 'cream';
  });

  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isBlackedOut, setIsBlackedOut] = useState(false);

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const quizSectionRef = useRef<HTMLDivElement>(null);

  // Periodically refresh lock state so 1-hour unlocks re-lock cleanly
  useEffect(() => {
    if (!activeReaderBook) return;
    const interval = window.setInterval(() => setUnlockTick((t) => t + 1), 30000);
    return () => window.clearInterval(interval);
  }, [activeReaderBook]);

  // Reset state when switching books
  useEffect(() => {
    if (activeReaderBook) {
      const initialLang = resolveBookLanguage(activeReaderBook, language || 'am');
      setCurrentChapterIdx(0);
      setUserAnswers({});
      setTierFilter('all');
      setActiveLang(language || 'am');
      setEffectiveContentLang(initialLang);
      setIsTocOpen(false);
      setChapters([]);
      setQuizzesByChapterId({});
      setContentError(null);
      setAdNotice(null);
      setFallbackModalTarget(null);
    }
  }, [activeReaderBook?.id]);

  // Load ONLY active language JSON + quizzes.json (both cached in IndexedDB)
  useEffect(() => {
    if (!activeReaderBook) return;

    let cancelled = false;
    setIsLoadingContent(true);
    setContentError(null);

    void Promise.all([
      loadBookLanguageChapters(activeReaderBook, activeLang),
      loadBookQuizzes(activeReaderBook),
    ])
      .then(([langRes, quizMap]) => {
        if (cancelled) return;
        setChapters(langRes.chapters);
        setEffectiveContentLang(langRes.effectiveLang);
        setQuizzesByChapterId(quizMap);
        if (langRes.chapters.length === 0) {
          setContentError(
            activeLang === 'am'
              ? 'የዚህ መጽሐፍ ገጽ አልተገኘም። እባክዎ ኢንተርኔትዎን ያረጋግጡ።'
              : activeLang === 'om'
              ? 'Qabiyyeen kitaaba kanaa hin argamne.'
              : 'Chapter content file could not be loaded for this book.'
          );
        }
        setIsLoadingContent(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Error loading static book content:', err);
        setContentError(err?.message || 'Failed to load book content.');
        setIsLoadingContent(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeReaderBook?.id, activeLang, reloadTrigger]);

  useEffect(() => {
    safeSetItem(READER_ZOOM_STORAGE_KEY, String(zoomPercent));
  }, [zoomPercent]);

  useEffect(() => {
    safeSetItem('ewket_reader_theme', readerTheme);
  }, [readerTheme]);

  // 3-second promo countdown fallback (strictly online only!)
  useEffect(() => {
    if (!fallbackModalTarget || !activeReaderBook) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setFallbackModalTarget(null);
      setAdNotice({
        type: 'offline',
        text:
          activeLang === 'am'
            ? 'ለመክፈት እባክዎ ኢንተርኔትዎን ያብሩ።'
            : activeLang === 'om'
            ? 'Banuuf maaloo interneetii bani.'
            : 'Please turn on internet to unlock.',
      });
      return;
    }

    if (fallbackCountdown <= 0) {
      // Final online check before granting unlock
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setFallbackModalTarget(null);
        setAdNotice({
          type: 'offline',
          text:
            activeLang === 'am'
              ? 'ለመክፈት እባክዎ ኢንተርኔትዎን ያብሩ።'
              : activeLang === 'om'
              ? 'Banuuf maaloo interneetii bani.'
              : 'Please turn on internet to unlock.',
        });
        return;
      }

      if (fallbackModalTarget.kind === 'chapter_pair') {
        grantChapterPairUnlock(activeReaderBook.id, fallbackModalTarget.evenChapterNumber);
        setAdNotice({
          type: 'unlocked',
          text:
            activeLang === 'am'
              ? `ምዕራፍ ${fallbackModalTarget.evenChapterNumber} እና ${fallbackModalTarget.evenChapterNumber + 1} ለ1 ሰዓት ተከፍተዋል!`
              : activeLang === 'om'
              ? `Boqonnaan ${fallbackModalTarget.evenChapterNumber} fi ${fallbackModalTarget.evenChapterNumber + 1} sa’aatii 1f banamaniiru!`
              : `Unlocked Chapters ${fallbackModalTarget.evenChapterNumber} & ${fallbackModalTarget.evenChapterNumber + 1} for 1 hour!`,
        });
      } else {
        grantExamTiersUnlock(activeReaderBook.id);
        setAdNotice({
          type: 'unlocked',
          text:
            activeLang === 'am'
              ? 'Tier 2 እና Tier 3 ጥያቄዎች ለ1 ሰዓት ተከፍተዋል!'
              : activeLang === 'om'
              ? 'Gaaffileen Tier 2 fi Tier 3 sa’aatii 1f banamaniiru!'
              : 'Unlocked Tier 2 & Tier 3 (Questions 21–60) for 1 hour!',
        });
      }
      setFallbackModalTarget(null);
      setUnlockTick((t) => t + 1);
      return;
    }

    const timer = window.setTimeout(() => setFallbackCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [fallbackModalTarget, fallbackCountdown, activeReaderBook, activeLang]);

  // Strict Anti-Screenshot & Focus Blackout Protection
  useEffect(() => {
    if (!activeReaderBook) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setIsBlackedOut(true);
      } else {
        window.setTimeout(() => setIsBlackedOut(false), 600);
      }
    };

    const handleBlur = () => setIsBlackedOut(true);
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        window.setTimeout(() => setIsBlackedOut(false), 600);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        e.stopPropagation();
        setIsBlackedOut(true);
        window.setTimeout(() => setIsBlackedOut(false), 3000);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && ['p', 's', 'c', 'u'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        e.stopPropagation();
        setIsBlackedOut(true);
        window.setTimeout(() => setIsBlackedOut(false), 2500);
        return;
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        ['3', '4', 's'].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        e.stopPropagation();
        setIsBlackedOut(true);
        window.setTimeout(() => setIsBlackedOut(false), 3000);
      }
    };

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      setIsBlackedOut(true);
      window.setTimeout(() => setIsBlackedOut(false), 2000);
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('copy', handleCopy);
    window.addEventListener('cut', handleCopy);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('copy', handleCopy);
      window.removeEventListener('cut', handleCopy);
    };
  }, [activeReaderBook]);

  if (!activeReaderBook) return null;

  // Read unlockTick so React recomputes lock states on expiry tick
  const now = Date.now() + unlockTick * 0;
  const isAmharic = activeLang === 'am';

  const currentChapter: Chapter | undefined = chapters[currentChapterIdx] || chapters[0];
  const activeChapterNum = currentChapter?.chapterNumber || currentChapterIdx + 1;
  const isCurrentChapterUnlocked = isChapterUnlocked(activeReaderBook.id, activeChapterNum, now);
  const requiredEvenNum = getRequiredUnlockChapterNumber(activeChapterNum);
  const currentChapterRemainingMs = getChapterUnlockRemainingMs(
    activeReaderBook.id,
    activeChapterNum,
    now
  );

  // Special single-chapter Exam Prep rule:
  // Tier 1 (first 20 questions) FREE, Tier 2 & Tier 3 (21–60) unlocked by 1 ad for 1 hour!
  const chapterQuiz: QuizQuestion[] = currentChapter
    ? quizzesByChapterId[currentChapter.id] || currentChapter.quiz || []
    : [];
  const isSingleChapterExamPrep =
    activeReaderBook.materialType === 'exam_prep' && chapters.length === 1 && chapterQuiz.length > 20;
  const examTiersUnlocked = isExamTiersUnlocked(activeReaderBook.id, now);
  const examTiersRemainingMs = getExamTiersUnlockRemainingMs(activeReaderBook.id, now);

  const isQuestionLocked = (q: QuizQuestion, indexInAll: number): boolean => {
    if (!isSingleChapterExamPrep || examTiersUnlocked) return false;
    if (q.tier) return q.tier !== 'Tier 1';
    return indexInAll >= 20;
  };

  const hasTiers = chapterQuiz.some((q) => Boolean(q.tier));
  const rawDisplayedQuiz =
    tierFilter === 'all'
      ? chapterQuiz
      : chapterQuiz.filter((q) => q.tier === tierFilter);

  const unlockedDisplayedQuiz = rawDisplayedQuiz.filter((q) => {
    const idxAll = chapterQuiz.indexOf(q);
    return !isQuestionLocked(q, idxAll);
  });
  const lockedQuestionsCount = rawDisplayedQuiz.length - unlockedDisplayedQuiz.length;

  const triggerAdUnlock = async (target: PendingUnlockTarget) => {
    setAdNotice(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAdNotice({
        type: 'offline',
        text:
          activeLang === 'am'
            ? 'ለመክፈት እባክዎ ኢንተርኔትዎን ያብሩ።'
            : activeLang === 'om'
            ? 'Banuuf maaloo interneetii bani.'
            : 'Please turn on internet to unlock.',
      });
      return;
    }

    setIsUnlockingAd(true);
    try {
      const result = await attemptRewardedAd();
      if (result.status === 'offline') {
        setAdNotice({
          type: 'offline',
          text:
            activeLang === 'am'
              ? 'ለመክፈት እባክዎ ኢንተርኔትዎን ያብሩ።'
              : activeLang === 'om'
              ? 'Banuuf maaloo interneetii bani.'
              : 'Please turn on internet to unlock.',
        });
        return;
      }

      if (result.status === 'unlocked') {
        if (target.kind === 'chapter_pair') {
          grantChapterPairUnlock(activeReaderBook.id, target.evenChapterNumber);
          setAdNotice({
            type: 'unlocked',
            text:
              activeLang === 'am'
                ? `ምዕራፍ ${target.evenChapterNumber} እና ${target.evenChapterNumber + 1} ለ1 ሰዓት ተከፍተዋል!`
                : activeLang === 'om'
                ? `Boqonnaan ${target.evenChapterNumber} fi ${target.evenChapterNumber + 1} sa’aatii 1f banamaniiru!`
                : `Unlocked Chapters ${target.evenChapterNumber} & ${target.evenChapterNumber + 1} for 1 hour!`,
          });
        } else {
          grantExamTiersUnlock(activeReaderBook.id);
          setAdNotice({
            type: 'unlocked',
            text:
              activeLang === 'am'
                ? 'Tier 2 እና Tier 3 ጥያቄዎች ለ1 ሰዓት ተከፍተዋል!'
                : activeLang === 'om'
                ? 'Gaaffileen Tier 2 fi Tier 3 sa’aatii 1f banamaniiru!'
                : 'Unlocked Tier 2 & Tier 3 (Questions 21–60) for 1 hour!',
          });
        }
        setUnlockTick((t) => t + 1);
        return;
      }

      // Online fallback: 3-second promo countdown
      setFallbackCountdown(3);
      setFallbackModalTarget(target);
    } finally {
      setIsUnlockingAd(false);
    }
  };

  const handleSelectChapter = (idx: number) => {
    setCurrentChapterIdx(idx);
    setUserAnswers({});
    setTierFilter('all');
    setIsTocOpen(false);
    setAdNotice(null);
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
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

  const answeredCount = Object.keys(userAnswers).length;

  const handleZoomOut = () => setZoomPercent((prev) => Math.max(MIN_ZOOM, prev - ZOOM_STEP));
  const handleZoomIn = () => setZoomPercent((prev) => Math.min(MAX_ZOOM, prev + ZOOM_STEP));
  const handleResetZoom = () => setZoomPercent(DEFAULT_ZOOM);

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
      zoomBtn: 'text-slate-200 hover:bg-slate-700 hover:text-white disabled:opacity-35',
      zoomBadge: 'text-slate-300 hover:bg-slate-700/80',
      zoomBadgeActive: 'text-amber-400 bg-amber-500/15 hover:bg-amber-500/25',
      watermarkColor: '#cbd5e1',
      quizBanner: 'bg-slate-900 border-slate-800 text-slate-100',
      quizCard: 'bg-slate-900/90 border-slate-800 text-slate-100',
      optionDefault: 'bg-slate-800/70 hover:bg-slate-800 border-slate-700/80 text-slate-200',
      optionDimmed: 'bg-slate-950/60 border-slate-800/60 text-slate-500 opacity-65',
      optionBadge: 'bg-slate-700 text-slate-200',
      explanationBg: 'bg-slate-800/75 border-slate-700 text-slate-200',
      mutedText: 'text-slate-400',
      chipActive: 'bg-indigo-600/20 border-indigo-500 text-indigo-300 font-bold',
      chipIdle: 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200',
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
      zoomBtn: 'text-[#3d2e1e] hover:bg-[#ebdcb9] hover:text-[#2b1f13] disabled:opacity-35',
      zoomBadge: 'text-[#5a4228] hover:bg-[#ebdcb9]',
      zoomBadgeActive: 'text-[#8c6b3f] bg-[#ebdcb9]/90 hover:bg-[#dfcfa7]',
      watermarkColor: '#5c4024',
      quizBanner: 'bg-[#f4e7ca] border-[#d8c599] text-[#2b1f13]',
      quizCard: 'bg-[#f7ebd2] border-[#dfd0ae] text-[#2b1f13]',
      optionDefault: 'bg-[#efe1c2] hover:bg-[#e7d6b0] border-[#d8c599] text-[#3d2e1e]',
      optionDimmed: 'bg-[#f3e6ca] border-[#e4d5b3] text-[#8a755b] opacity-70',
      optionBadge: 'bg-[#d8c599] text-[#2b1f13]',
      explanationBg: 'bg-[#efe1c2] border-[#cbb586] text-[#3d2e1e]',
      mutedText: 'text-[#6e5538]',
      chipActive: 'bg-[#8c6b3f] border-[#6e512c] text-white font-bold',
      chipIdle: 'bg-[#ebdcb9]/70 border-[#d8c599] text-[#5a4228] hover:bg-[#e2d0a5]',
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
      zoomBtn: 'text-slate-800 hover:bg-slate-100 hover:text-black disabled:opacity-35',
      zoomBadge: 'text-slate-700 hover:bg-slate-100',
      zoomBadgeActive: 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100',
      watermarkColor: '#334155',
      quizBanner: 'bg-slate-50 border-slate-200 text-slate-900',
      quizCard: 'bg-white border-slate-200 text-slate-900 shadow-sm',
      optionDefault: 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800',
      optionDimmed: 'bg-slate-50 border-slate-200 text-slate-400 opacity-70',
      optionBadge: 'bg-slate-200 text-slate-800',
      explanationBg: 'bg-slate-50 border-slate-200 text-slate-800',
      mutedText: 'text-slate-500',
      chipActive: 'bg-indigo-600 border-indigo-600 text-white font-bold',
      chipIdle: 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100',
    },
  }[readerTheme];

  // Strict required watermark format:
  // መጻሕፍት ለተማሪ • @Books4Temari_Bot • <Telegram user ID/username or Reader>
  const watermarkIdentity =
    profile.telegramUsername ||
    (profile.telegramId ? `TG-${profile.telegramId}` : '') ||
    (profile.name && profile.name !== 'Reader' ? profile.name : 'Reader');
  const watermarkPhrase = `መጻሕፍት ለተማሪ • ${TELEGRAM_BOT_HANDLE} • ${watermarkIdentity}`;

  const chapterPrefix = activeLang === 'en' ? 'Part' : activeLang === 'am' ? 'ክፍል' : 'Kutaa';
  const readingBody = getChapterContent(currentChapter, effectiveContentLang);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${themeStyles.wrapper} drm-protected transition-colors duration-200 select-none`}
    >
      {/* Top Reader Navigation Bar */}
      <header
        className={`shrink-0 border-b px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 shadow-sm z-30 ${themeStyles.header}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsTocOpen(!isTocOpen)}
            className={`p-2 rounded-xl transition cursor-pointer border ${themeStyles.footerBtn}`}
            title={
              activeLang === 'en'
                ? 'Table of Contents'
                : activeLang === 'om'
                ? 'Baafata Boqonnaalee'
                : 'የምዕራፎች ማውጫ'
            }
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className={`text-[10px] sm:text-[11px] font-bold truncate ${themeStyles.chapterNum}`}>
              {activeLang === 'am'
                ? `${activeReaderBook.grade}ኛ ክፍል`
                : activeLang === 'om'
                ? `Kutaa ${activeReaderBook.grade}`
                : `Grade ${activeReaderBook.grade}`}{' '}
              ·{' '}
              {activeLang === 'en'
                ? activeReaderBook.subjectEn || activeReaderBook.subject
                : activeReaderBook.subjectAm || activeReaderBook.subjectEn}
            </div>
            <h2
              className={`text-xs sm:text-sm font-extrabold truncate max-w-[140px] sm:max-w-xs md:max-w-md ${themeStyles.headerTitle}`}
            >
              {getBookTitle(activeReaderBook, activeLang)}
            </h2>
          </div>
        </div>

        {/* Right Controls: 3-Language Switcher, 3 Themes, Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className={`flex items-center rounded-xl p-0.5 border ${themeStyles.controlsBg}`}
            role="group"
            aria-label="Reader Language"
          >
            {(
              [
                { code: 'en', short: 'EN', full: 'EN' },
                { code: 'am', short: 'አማ', full: 'አማርኛ' },
                { code: 'om', short: 'OM', full: 'Oromoo' },
              ] as const
            ).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setActiveLang(item.code)}
                className={`px-2 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
                  activeLang === item.code
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : themeStyles.controlBtn
                }`}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.full}</span>
              </button>
            ))}
          </div>

          <div className={`flex items-center rounded-xl p-0.5 border ${themeStyles.controlsBg}`}>
            <button
              type="button"
              onClick={() => setReaderTheme('dark')}
              className={`p-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                readerTheme === 'dark'
                  ? 'bg-slate-700 text-amber-400 shadow-sm'
                  : themeStyles.controlBtn
              }`}
              title="Dark"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setReaderTheme('cream')}
              className={`p-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                readerTheme === 'cream'
                  ? 'bg-[#d8c599] text-[#2b1f13] shadow-sm font-extrabold'
                  : themeStyles.controlBtn
              }`}
              title="Coffee / Sepia"
            >
              <Coffee className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setReaderTheme('light')}
              className={`p-1.5 sm:px-2 sm:py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                readerTheme === 'light'
                  ? 'bg-white text-slate-950 shadow-sm border border-slate-300 font-extrabold'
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
            title={activeLang === 'en' ? 'Close' : activeLang === 'om' ? 'Cufi' : 'ዝጋ'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Horizontal Chapter Selection Bar */}
      {chapters.length > 0 && (
        <div
          className={`shrink-0 border-b px-3 sm:px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar z-20 ${themeStyles.subBar}`}
        >
          {chapters.map((ch, idx) => {
            const num = ch.chapterNumber || idx + 1;
            const unlocked = isChapterUnlocked(activeReaderBook.id, num, now);
            const remMs = num > 1 && unlocked ? getChapterUnlockRemainingMs(activeReaderBook.id, num, now) : 0;
            const qCount = quizzesByChapterId[ch.id]?.length || ch.quiz?.length || 0;

            return (
              <button
                key={ch.id || idx}
                type="button"
                onClick={() => handleSelectChapter(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition border cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  currentChapterIdx === idx ? themeStyles.chipActive : themeStyles.chipIdle
                }`}
              >
                {!unlocked && <Lock className="w-3 h-3 shrink-0 text-amber-500" />}
                <span>
                  {chapterPrefix} {num}: {getChapterTitle(ch, effectiveContentLang)}
                </span>
                {remMs > 0 && (
                  <span className="text-[10px] font-mono text-emerald-500 font-bold">
                    {formatRemainingTime(remMs)}
                  </span>
                )}
                {qCount > 0 && (
                  <span className="opacity-75 font-mono tabular-nums text-[10px]">
                    ({qCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Chapter TOC Drawer */}
      {isTocOpen && (
        <div className="absolute top-14 left-0 bottom-0 w-72 sm:w-80 bg-slate-900 border-r border-slate-800 shadow-2xl z-40 p-4 overflow-y-auto text-slate-100">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300">
              {activeLang === 'en'
                ? 'Table of Contents'
                : activeLang === 'om'
                ? 'Baafata Boqonnaalee'
                : 'የምዕራፎች ማውጫ'}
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
              const num = ch.chapterNumber || idx + 1;
              const unlocked = isChapterUnlocked(activeReaderBook.id, num, now);
              const remMs = num > 1 && unlocked ? getChapterUnlockRemainingMs(activeReaderBook.id, num, now) : 0;
              const qCount = quizzesByChapterId[ch.id]?.length || ch.quiz?.length || 0;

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
                    {num}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 flex items-start justify-between gap-1.5">
                      <span>{getChapterTitle(ch, effectiveContentLang)}</span>
                      {!unlocked && (
                        <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                      {num === 1 && (
                        <span className="text-emerald-400 font-semibold">
                          {activeLang === 'am' ? 'ነፃ' : activeLang === 'om' ? 'Bilisa' : 'Free'}
                        </span>
                      )}
                      {remMs > 0 && (
                        <span className="text-amber-300 font-mono font-semibold inline-flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {formatRemainingTime(remMs)}
                        </span>
                      )}
                      {qCount > 0 && (
                        <span className="text-indigo-300 font-medium">
                          {qCount} {activeLang === 'am' ? 'ጥያቄ' : 'Qs'}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3-Second Online Promo Fallback Modal */}
      {fallbackModalTarget && (
        <div className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto font-black text-2xl tabular-nums">
              {fallbackCountdown}
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-black text-white">
                {activeLang === 'am'
                  ? 'መጻሕፍት ለተማሪ • ነፃ ትምህርት'
                  : activeLang === 'om'
                  ? 'Books4Temari • Barnoota Bilisaa'
                  : 'Sponsored Break • Books4Temari'}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {activeLang === 'am'
                  ? `ለአዳዲስ መጻሕፍትና ፈተናዎች ${TELEGRAM_CHANNEL_HANDLE} እና ${TELEGRAM_BOT_HANDLE} ይቀላቀሉ።`
                  : activeLang === 'om'
                  ? `Kitaabota fi qormaata haaraaf ${TELEGRAM_CHANNEL_HANDLE} fi ${TELEGRAM_BOT_HANDLE} hordofi.`
                  : `Join ${TELEGRAM_CHANNEL_HANDLE} & ${TELEGRAM_BOT_HANDLE} for daily Grade 6–12 study guides.`}
              </p>
            </div>
            <div className="text-[11px] font-bold text-emerald-400">
              {activeLang === 'am'
                ? `በ ${fallbackCountdown} ሰከንድ ውስጥ ይከፈታል...`
                : activeLang === 'om'
                ? `Sekondii ${fallbackCountdown} keessatti banama...`
                : `Unlocking for 1 hour in ${fallbackCountdown}s...`}
            </div>
          </div>
        </div>
      )}

      {/* Anti-Screenshot Instant Blackout Overlay */}
      {isBlackedOut && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center select-none">
          <div className="bg-rose-950/90 border-2 border-rose-500 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/40 flex items-center justify-center mx-auto animate-pulse">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-base sm:text-lg font-black text-white leading-snug">
              {isAmharic
                ? '⚠️ ስክሪን ሻት አልተፈቀደም! ይህ መጽሐፍ በዲጂታል የቅጂ መብት ጥበቃ የተጠበቀ ነው።'
                : '⚠️ Screenshots are not permitted! This content is watermarked and protected.'}
            </h2>
            <p className="text-xs text-rose-200/80 leading-relaxed font-medium">
              {watermarkPhrase}
            </p>
          </div>
        </div>
      )}

      {/* Reader Content Body with Strict Layered Watermark (~0.16 opacity) */}
      <main
        ref={mainScrollRef}
        className="relative flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-10 md:px-16 max-w-4xl mx-auto w-full"
      >
        <div
          className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0 flex flex-wrap content-start justify-around gap-y-28 gap-x-12 p-8"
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
          className="relative z-10 space-y-6"
          style={{
            filter: isBlackedOut ? 'blur(60px)' : 'none',
            transition: 'filter 0.15s ease-out',
          }}
        >
          {adNotice && (
            <div
              className={`rounded-2xl border px-4 py-3 text-xs font-bold flex items-center justify-between gap-2 ${
                adNotice.type === 'offline'
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                  : adNotice.type === 'unlocked'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                  : themeStyles.quizBanner
              }`}
            >
              <span className="flex items-center gap-2">
                {adNotice.type === 'offline' ? (
                  <WifiOff className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{adNotice.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setAdNotice(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {effectiveContentLang !== activeLang && chapters.length > 0 && (
            <div className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${themeStyles.quizBanner}`}>
              {activeLang === 'am'
                ? `ይህ መጽሐፍ በ ${effectiveContentLang.toUpperCase()} ቋንቋ ቀርቧል።`
                : activeLang === 'om'
                ? `Kitaabni kun afaan ${effectiveContentLang.toUpperCase()} tiin dhiyaateera.`
                : `Showing available edition in ${effectiveContentLang.toUpperCase()}.`}
            </div>
          )}

          {isLoadingContent ? (
            <div className="flex flex-col items-center justify-center py-24 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
              <p className={`text-xs sm:text-sm font-semibold ${themeStyles.mutedText}`}>
                {activeLang === 'en'
                  ? 'Loading book...'
                  : activeLang === 'om'
                  ? 'Kitaaba fe’aa jira...'
                  : 'መጽሐፉን በመጫን ላይ...'}
              </p>
            </div>
          ) : contentError ? (
            <div className="max-w-md mx-auto my-16 p-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-center space-y-3">
              <p className="text-xs sm:text-sm font-bold text-rose-400">{contentError}</p>
              <button
                type="button"
                onClick={() => setReloadTrigger((c) => c + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {activeLang === 'en'
                    ? 'Retry'
                    : activeLang === 'om'
                    ? 'Irra Deebi’i'
                    : 'እንደገና ሞክር'}
                </span>
              </button>
            </div>
          ) : !isCurrentChapterUnlocked && requiredEvenNum !== null ? (
            <div className="max-w-lg mx-auto my-8 sm:my-12">
              <div
                className={`rounded-3xl border p-6 sm:p-8 shadow-xl text-center space-y-5 ${themeStyles.quizCard}`}
              >
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>

                <div className="space-y-2">
                  <div className={`text-xs font-bold uppercase tracking-wider ${themeStyles.chapterNum}`}>
                    {chapterPrefix} {requiredEvenNum} &amp; {requiredEvenNum + 1}
                  </div>
                  <h2 className={`text-lg sm:text-xl font-black leading-snug ${themeStyles.headerTitle}`}>
                    {activeLang === 'en'
                      ? `Watch 1 Short Ad to Unlock ${chapterPrefix} ${requiredEvenNum} & ${requiredEvenNum + 1}`
                      : activeLang === 'om'
                      ? `Beeksisa Gabaabaa 1 Ilaaliitii ${chapterPrefix} ${requiredEvenNum} fi ${requiredEvenNum + 1} Bani`
                      : `${chapterPrefix} ${requiredEvenNum} እና ${requiredEvenNum + 1}ን ለመክፈት 1 አጭር ማስታወቂያ ይመልከቱ`}
                  </h2>
                  <p className={`text-xs sm:text-sm leading-relaxed ${themeStyles.mutedText}`}>
                    {activeLang === 'en'
                      ? `Unlocks both ${chapterPrefix} ${requiredEvenNum} and ${requiredEvenNum + 1} free for 1 full hour. Requires an active internet connection.`
                      : activeLang === 'om'
                      ? `${chapterPrefix} ${requiredEvenNum} fi ${requiredEvenNum + 1} sa’aatii 1 guutuuf bilisaan bana. Interneetii barbaada.`
                      : `ሁለቱንም ምዕራፎች ለ1 ሰዓት ሙሉ በነፃ ይከፍታል። ኢንተርኔት ያስፈልጋል።`}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isUnlockingAd}
                  onClick={() =>
                    void triggerAdUnlock({
                      kind: 'chapter_pair',
                      evenChapterNumber: requiredEvenNum,
                    })
                  }
                  className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-black py-3.5 px-4 rounded-2xl text-xs sm:text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2 active:scale-95"
                >
                  {isUnlockingAd ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <PlayCircle className="w-5 h-5" />
                  )}
                  <span>
                    {activeLang === 'en'
                      ? `Watch Ad — Unlock for 1 Hour`
                      : activeLang === 'om'
                      ? `Beeksisa Ilaali — Sa’aatii 1f Bani`
                      : `ማስታወቂያ ይመልከቱ — ለ1 ሰዓት ክፈት`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectChapter(0)}
                  className={`text-xs font-semibold underline underline-offset-4 cursor-pointer opacity-80 hover:opacity-100 transition ${themeStyles.mutedText}`}
                >
                  {activeLang === 'en'
                    ? '← Back to Free Chapter 1'
                    : activeLang === 'om'
                    ? '← Gara Boqonnaa 1 Bilisaatti Deebi’i'
                    : '← ወደ ነፃው ምዕራፍ 1 ተመለስ'}
                </button>
              </div>
            </div>
          ) : currentChapter ? (
            <div
              style={{ fontSize: `${(16 * zoomPercent) / 100}px` }}
              className="space-y-8 min-w-0 break-words transition-[font-size] duration-150"
            >
              {currentChapterRemainingMs > 0 && (
                <div className={`rounded-2xl border px-4 py-2 flex items-center justify-between gap-2 text-xs ${themeStyles.quizBanner}`}>
                  <span className="font-bold text-emerald-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {activeLang === 'en'
                        ? `Unlocked for ${formatRemainingTime(currentChapterRemainingMs)}`
                        : activeLang === 'om'
                        ? `Sa’aatii ${formatRemainingTime(currentChapterRemainingMs)} hafeera`
                        : `ለ${formatRemainingTime(currentChapterRemainingMs)} ተከፍቷል`}
                    </span>
                  </span>
                  <span className="text-[10px] font-mono opacity-75">
                    {chapterPrefix} {requiredEvenNum} &amp; {(requiredEvenNum || 0) + 1}
                  </span>
                </div>
              )}

              <article className="space-y-6 text-[1em] leading-relaxed font-normal min-w-0">
                <div
                  className={`pb-4 border-b flex flex-col sm:flex-row sm:items-end justify-between gap-3 ${themeStyles.chapterTitle}`}
                >
                  <div className="min-w-0">
                    <span className={`text-[0.75em] font-bold uppercase tracking-widest ${themeStyles.chapterNum}`}>
                      {chapterPrefix} {activeChapterNum}
                    </span>
                    <h1 className={`text-[1.4em] sm:text-[1.75em] font-black mt-1 leading-tight break-words ${themeStyles.headerTitle}`}>
                      {getChapterTitle(currentChapter, effectiveContentLang)}
                    </h1>
                    {currentChapter.readingMinutes && (
                      <div className={`text-[0.75em] mt-1 ${themeStyles.mutedText}`}>
                        {currentChapter.readingMinutes}{' '}
                        {activeLang === 'en' ? 'min read' : activeLang === 'om' ? 'daqiiqaa dubbisaa' : 'ደቂቃ ንባብ'}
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
                        {activeLang === 'en'
                          ? `Jump to Quiz (${chapterQuiz.length})`
                          : activeLang === 'om'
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

              {/* Interactive Quiz Bank View */}
              {chapterQuiz.length > 0 && (
                <section ref={quizSectionRef} className="pt-6 border-t border-current/15 space-y-5 min-w-0">
                  <div
                    className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm min-w-0 ${themeStyles.quizBanner}`}
                  >
                    <div className="min-w-0">
                      <h3 className="text-[1.05em] sm:text-[1.15em] font-extrabold flex items-center gap-2 break-words">
                        <Target className="w-[1.2em] h-[1.2em] text-indigo-500 shrink-0" />
                        <span>
                          {activeLang === 'en'
                            ? 'Master Exam Bank'
                            : activeLang === 'om'
                            ? 'Baankii Gaaffilee Qormaataa'
                            : 'የፈተና ጥያቄዎች ባንክ'}
                        </span>
                      </h3>
                      <p className={`text-[0.75em] mt-0.5 tabular-nums ${themeStyles.mutedText}`}>
                        {answeredCount} / {chapterQuiz.length}{' '}
                        {activeLang === 'en'
                          ? 'answered'
                          : activeLang === 'om'
                          ? 'deebi’amaniiru'
                          : 'ተመልሰዋል'}
                        {isSingleChapterExamPrep && examTiersUnlocked && examTiersRemainingMs > 0 && (
                          <span className="ml-2 text-emerald-500 font-bold">
                            · Tier 2/3 ({formatRemainingTime(examTiersRemainingMs)})
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
                      <div className={`px-3.5 py-1.5 rounded-xl border text-center ${themeStyles.controlsBg}`}>
                        <span className={`text-[0.65em] block font-semibold uppercase tracking-wider ${themeStyles.mutedText}`}>
                          {activeLang === 'en' ? 'Score' : activeLang === 'om' ? 'Qabxii' : 'ውጤት'}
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
                          title="Reset Quiz"
                        >
                          <RotateCcw className="w-[1.1em] h-[1.1em]" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Tier Filter Chips */}
                  {hasTiers && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                      {(['all', 'Tier 1', 'Tier 2', 'Tier 3'] as const).map((tier) => {
                        const count =
                          tier === 'all'
                            ? chapterQuiz.length
                            : chapterQuiz.filter((q) => q.tier === tier).length;
                        if (tier !== 'all' && count === 0) return null;
                        const lockedTier =
                          isSingleChapterExamPrep &&
                          !examTiersUnlocked &&
                          (tier === 'Tier 2' || tier === 'Tier 3');
                        return (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => setTierFilter(tier)}
                            className={`px-3 py-1.5 rounded-lg text-[0.75em] border transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                              tierFilter === tier ? themeStyles.chipActive : themeStyles.chipIdle
                            }`}
                          >
                            {lockedTier && <Lock className="w-3 h-3 text-amber-500" />}
                            <span>
                              {tier === 'all'
                                ? activeLang === 'en'
                                  ? `All (${count})`
                                  : activeLang === 'om'
                                  ? `Hunda (${count})`
                                  : `ሁሉም (${count})`
                                : `${tier} (${count})`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Unlocked Questions */}
                  <div className="space-y-4 min-w-0">
                    {unlockedDisplayedQuiz.map((q, qIndex) => {
                      const selected = userAnswers[q.id];
                      const isAnswered = selected !== undefined;
                      const isCorrect = selected === q.correctAnswer;

                      return (
                        <div
                          key={q.id ?? qIndex}
                          className={`border rounded-2xl p-4 sm:p-5 space-y-3.5 transition min-w-0 ${themeStyles.quizCard}`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[0.75em]">
                            <span className="font-mono font-bold text-indigo-500 tabular-nums">
                              Q{String(q.id || qIndex + 1).padStart(2, '0')}
                            </span>
                            {q.tier && (
                              <span
                                className={`text-[0.9em] font-bold ${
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
                            {getMultilingualText(q.question, activeLang)}
                          </p>

                          <div className="grid grid-cols-1 gap-2 pt-1 min-w-0">
                            {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                              const optText = getMultilingualText(q.options[optKey], activeLang);
                              const isThisChosen = selected === optKey;
                              const isThisCorrect = q.correctAnswer === optKey;

                              let btnStyle = themeStyles.optionDefault;
                              let badgeStyle = themeStyles.optionBadge;

                              if (isAnswered) {
                                if (isThisCorrect) {
                                  btnStyle =
                                    'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-300 font-bold ring-1 ring-emerald-500';
                                  badgeStyle = 'bg-emerald-500 text-white';
                                } else if (isThisChosen) {
                                  btnStyle =
                                    'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-300 font-bold ring-1 ring-rose-500';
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
                                  className={`w-full text-left p-3 rounded-xl border text-[0.85em] sm:text-[0.92em] flex items-start gap-2.5 sm:gap-3 transition min-w-0 ${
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
                              className={`mt-2 p-3.5 rounded-xl border text-[0.85em] sm:text-[0.9em] space-y-1.5 min-w-0 break-words ${
                                isCorrect
                                  ? 'bg-emerald-500/10 border-emerald-500/40'
                                  : themeStyles.explanationBg
                              }`}
                            >
                              <div className="font-bold flex items-center gap-1.5 text-[0.9em] text-emerald-500">
                                <CheckCircle2 className="w-[1.15em] h-[1.15em] shrink-0" />
                                <span>
                                  {activeLang === 'en'
                                    ? 'Correct Answer'
                                    : activeLang === 'om'
                                    ? 'Deebii Sirrii'
                                    : 'ትክክለኛ መልስ'}
                                  : {q.correctAnswer}
                                </span>
                              </div>
                              <p className="leading-relaxed text-[0.95em] break-words">
                                <strong className="font-bold">
                                  {activeLang === 'en'
                                    ? 'Explanation: '
                                    : activeLang === 'om'
                                    ? 'Ibsa: '
                                    : 'ማብራሪያ፦ '}
                                </strong>
                                {getMultilingualText(q.explanation, activeLang)}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Single-Chapter Exam Prep Tier 2 & Tier 3 Ad Gate */}
                  {isSingleChapterExamPrep && !examTiersUnlocked && lockedQuestionsCount > 0 && (
                    <div
                      className={`rounded-3xl border p-6 sm:p-8 text-center space-y-4 shadow-lg ${themeStyles.quizCard}`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 flex items-center justify-center mx-auto">
                        <Lock className="w-6 h-6" />
                      </div>
                      <div className="space-y-1.5">
                        <h4 className={`text-[1.1em] font-black ${themeStyles.headerTitle}`}>
                          {activeLang === 'en'
                            ? `Unlock Tier 2 & Tier 3 (${lockedQuestionsCount} More Questions)`
                            : activeLang === 'om'
                            ? `Tier 2 fi Tier 3 Bani (Gaaffilee ${lockedQuestionsCount})`
                            : `Tier 2 እና Tier 3ን ይክፈቱ (${lockedQuestionsCount} ተጨማሪ ጥያቄዎች)`}
                        </h4>
                        <p className={`text-[0.8em] leading-relaxed ${themeStyles.mutedText}`}>
                          {activeLang === 'en'
                            ? 'Tier 1 (first 20 questions) is free. Watch 1 short ad to unlock questions 21–60 for 1 hour.'
                            : activeLang === 'om'
                            ? 'Tier 1 (gaaffilee 20 duraa) bilisa. Gaaffilee 21–60 sa’aatii 1f banuuf beeksisa 1 ilaali.'
                            : 'Tier 1 (የመጀመሪያዎቹ 20 ጥያቄዎች) ነፃ ናቸው። ጥያቄ 21–60ን ለ1 ሰዓት ለመክፈት 1 አጭር ማስታወቂያ ይመልከቱ።'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isUnlockingAd}
                        onClick={() => void triggerAdUnlock({ kind: 'exam_tiers' })}
                        className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-slate-950 font-black px-6 py-3 rounded-2xl text-[0.85em] shadow-md transition cursor-pointer active:scale-95"
                      >
                        {isUnlockingAd ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <PlayCircle className="w-5 h-5" />
                        )}
                        <span>
                          {activeLang === 'en'
                            ? 'Watch Ad — Unlock Tier 2 & 3 (1h)'
                            : activeLang === 'om'
                            ? 'Beeksisa Ilaali — Tier 2 & 3 Bani (1s)'
                            : 'ማስታወቂያ ይመልከቱ — Tier 2 እና 3 ክፈት (1 ሰዓት)'}
                        </span>
                      </button>
                    </div>
                  )}
                </section>
              )}
            </div>
          ) : null}
        </div>
      </main>

      {/* Compact Thumb-Friendly A- | 100% | A+ Zoom Bar */}
      <div
        className={`shrink-0 border-t px-3 py-1.5 flex items-center justify-center z-30 ${themeStyles.zoomDock}`}
      >
        <div
          className={`inline-flex items-center gap-0.5 rounded-full p-0.5 border ${themeStyles.zoomPill}`}
          role="group"
          aria-label="Text zoom controls"
        >
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoomPercent <= MIN_ZOOM}
            className={`px-3 py-1 rounded-full text-xs font-black transition cursor-pointer disabled:cursor-not-allowed ${themeStyles.zoomBtn}`}
          >
            A-
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono tabular-nums transition cursor-pointer min-w-[3.25rem] text-center ${
              zoomPercent === DEFAULT_ZOOM ? themeStyles.zoomBadge : themeStyles.zoomBadgeActive
            }`}
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoomPercent >= MAX_ZOOM}
            className={`px-3 py-1 rounded-full text-xs font-black transition cursor-pointer disabled:cursor-not-allowed ${themeStyles.zoomBtn}`}
          >
            A+
          </button>
        </div>
      </div>

      {/* Footer Prev / Next Chapter Navigation */}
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
          <span>
            {activeLang === 'en' ? 'Previous' : activeLang === 'om' ? 'Kan Duraa' : 'ቀዳሚ'}
          </span>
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
          <span>
            {activeLang === 'en' ? 'Next' : activeLang === 'om' ? 'Kan Itti Aanu' : 'ቀጣይ'}
          </span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
