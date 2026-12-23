import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AcademicStream,
  Book,
  GradeLevel,
  Language,
  ReaderProfile,
} from '../types';
import { loadStaticCatalog } from '../services/staticBooks';
import { getCachedCatalog } from '../services/indexedDbCache';
import {
  purgeLegacyBooksCache,
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from '../services/safeLocalStorage';
import { initMonetagInAppInterstitial } from '../config/adsConfig';

const LANG_STORAGE_KEY = 'ewket_lang';
const PROFILE_STORAGE_KEY = 'books4temari_reader_profile_v1';

interface AppContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;

  currentTab: 'store' | 'library' | 'settings';
  setCurrentTab: (tab: 'store' | 'library' | 'settings') => void;

  books: Book[];
  isLoadingCatalog: boolean;
  catalogSource: 'network' | 'cache' | 'empty' | 'loading';
  reloadCatalog: () => Promise<void>;

  activeReaderBook: Book | null;
  openReader: (book: Book) => void;
  closeReader: () => void;

  profile: ReaderProfile;
  setProfileGrade: (grade: GradeLevel) => void;
  setProfileStream: (stream: AcademicStream) => void;
  toggleSavedBook: (bookId: string) => void;
  isBookSaved: (bookId: string) => boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function readInitialProfile(): ReaderProfile {
  try {
    const saved = safeGetItem(PROFILE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const grade = [6, 7, 8, 9, 10, 11, 12].includes(Number(parsed.grade))
          ? (Number(parsed.grade) as GradeLevel)
          : 12;
        return {
          name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Reader',
          grade,
          stream: parsed.stream === 'social' ? 'social' : 'natural',
          savedBookIds: Array.isArray(parsed.savedBookIds)
            ? parsed.savedBookIds.filter((id: unknown): id is string => typeof id === 'string')
            : [],
          recentBookIds: Array.isArray(parsed.recentBookIds)
            ? parsed.recentBookIds.filter((id: unknown): id is string => typeof id === 'string')
            : [],
          telegramUsername:
            typeof parsed.telegramUsername === 'string' ? parsed.telegramUsername : undefined,
          telegramId: typeof parsed.telegramId === 'number' ? parsed.telegramId : undefined,
        };
      }
    }
  } catch {
    // Fallback to clean default
  }
  return {
    name: 'Reader',
    grade: 12,
    stream: 'natural',
    savedBookIds: [],
    recentBookIds: [],
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    purgeLegacyBooksCache();
    // Clean up legacy auth/payment keys if present on returning devices
    safeRemoveItem('ewket_owner_session');
    safeRemoveItem('ewket_student_txns');
  }, []);

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = safeGetItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'am' || saved === 'om') return saved;
    return 'am';
  });

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    safeSetItem(LANG_STORAGE_KEY, lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === 'am' ? 'en' : prev === 'en' ? 'om' : 'am';
      safeSetItem(LANG_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const [currentTab, setCurrentTab] = useState<'store' | 'library' | 'settings'>('store');
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(true);
  const [catalogSource, setCatalogSource] = useState<'network' | 'cache' | 'empty' | 'loading'>('loading');
  const [activeReaderBook, setActiveReaderBook] = useState<Book | null>(null);
  const [profile, setProfile] = useState<ReaderProfile>(readInitialProfile);

  // Sync Telegram Mini App identity silently
  useEffect(() => {
    try {
      const tg = typeof window !== 'undefined' ? (window as any).Telegram?.WebApp : null;
      if (tg) {
        tg.ready?.();
        tg.expand?.();
        const tgUser = tg.initDataUnsafe?.user;
        if (tgUser) {
          const username = tgUser.username ? `@${tgUser.username}` : undefined;
          const fullName =
            [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim() ||
            username ||
            'Reader';
          const tgId = typeof tgUser.id === 'number' ? tgUser.id : undefined;

          setProfile((prev) => {
            const next: ReaderProfile = {
              ...prev,
              name: fullName,
              telegramUsername: username || prev.telegramUsername,
              telegramId: tgId ?? prev.telegramId,
            };
            safeSetItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
            return next;
          });
        }
      }
    } catch {
      // Non-fatal outside Telegram
    }

    void initMonetagInAppInterstitial();
  }, []);

  useEffect(() => {
    safeSetItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  }, [profile]);

  const reloadCatalog = useCallback(async () => {
    setIsLoadingCatalog(true);
    try {
      const result = await loadStaticCatalog();
      setBooks(result.books);
      setCatalogSource(result.source);
    } finally {
      setIsLoadingCatalog(false);
    }
  }, []);

  // Hydrate catalog from IndexedDB immediately, then refresh from `/books/catalog.json`
  useEffect(() => {
    let active = true;
    void getCachedCatalog().then((cached) => {
      if (active && cached && cached.books.length > 0) {
        setBooks((prev) => (prev.length === 0 ? cached.books : prev));
        setCatalogSource((prev) => (prev === 'loading' ? 'cache' : prev));
      }
    });

    void loadStaticCatalog().then((result) => {
      if (!active) return;
      setBooks(result.books);
      setCatalogSource(result.source);
      setIsLoadingCatalog(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const openReader = useCallback((book: Book) => {
    setActiveReaderBook(book);
    setProfile((prev) => {
      const recent = [book.id, ...prev.recentBookIds.filter((id) => id !== book.id)].slice(0, 30);
      return { ...prev, recentBookIds: recent };
    });
  }, []);

  const closeReader = useCallback(() => {
    setActiveReaderBook(null);
  }, []);

  const setProfileGrade = useCallback((grade: GradeLevel) => {
    setProfile((prev) => ({ ...prev, grade }));
  }, []);

  const setProfileStream = useCallback((stream: AcademicStream) => {
    setProfile((prev) => ({ ...prev, stream }));
  }, []);

  const toggleSavedBook = useCallback((bookId: string) => {
    setProfile((prev) => {
      const exists = prev.savedBookIds.includes(bookId);
      const nextSaved = exists
        ? prev.savedBookIds.filter((id) => id !== bookId)
        : [bookId, ...prev.savedBookIds];
      return { ...prev, savedBookIds: nextSaved };
    });
  }, []);

  const isBookSaved = useCallback(
    (bookId: string) => profile.savedBookIds.includes(bookId),
    [profile.savedBookIds]
  );

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        currentTab,
        setCurrentTab,
        books,
        isLoadingCatalog,
        catalogSource,
        reloadCatalog,
        activeReaderBook,
        openReader,
        closeReader,
        profile,
        setProfileGrade,
        setProfileStream,
        toggleSavedBook,
        isBookSaved,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
