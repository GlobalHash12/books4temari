import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AcademicStream, Book, GradeLevel, Language } from '../types';
import { loadStaticCatalog } from '../services/storage';
import { safeGetItem, safeSetItem } from '../services/safeLocalStorage';

const LANG_KEY = 'b4t_language';
const BOOKMARKS_KEY = 'b4t_bookmarks_v1';
const GRADE_KEY = 'ewket_store_grade';
const STREAM_KEY = 'ewket_store_stream';

export interface TelegramIdentity {
  displayName: string;
  watermarkLabel: string;
  username?: string;
  id?: number;
}

interface AppContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  currentTab: 'store' | 'library' | 'settings';
  setCurrentTab: (tab: 'store' | 'library' | 'settings') => void;

  // Static Catalog
  books: Book[];
  isLoadingCatalog: boolean;
  reloadCatalog: () => Promise<void>;

  // Active Reader
  activeReaderBook: Book | null;
  openReader: (book: Book) => void;
  closeReader: () => void;

  // Local Preferences & Bookmarks (My Library / My Shelf)
  preferredGrade: GradeLevel;
  setPreferredGrade: (g: GradeLevel) => void;
  preferredStream: AcademicStream;
  setPreferredStream: (s: AcademicStream) => void;
  bookmarkedBookIds: string[];
  isBookmarked: (bookId: string) => boolean;
  toggleBookmark: (bookId: string) => void;

  // Telegram user identity for watermark & greeting (no registration required)
  telegramIdentity: TelegramIdentity;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function readTelegramIdentity(): TelegramIdentity {
  try {
    const user = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initDataUnsafe?.user : undefined;
    if (user) {
      const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
      const username = user.username ? `@${user.username}` : undefined;
      const id = typeof user.id === 'number' ? user.id : undefined;
      const watermarkParts = [username || fullName || 'Reader', id ? `ID:${id}` : ''].filter(Boolean);
      return {
        displayName: fullName || username || 'Reader',
        watermarkLabel: watermarkParts.join(' • ') || 'Reader',
        username,
        id,
      };
    }
  } catch {
    // Ignore outside Telegram
  }
  return {
    displayName: 'Reader',
    watermarkLabel: 'Reader',
  };
}

function readInitialBookmarks(): string[] {
  const raw = safeGetItem(BOOKMARKS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = safeGetItem(LANG_KEY);
    return saved === 'en' || saved === 'om' || saved === 'am' ? saved : 'am';
  });

  const [currentTab, setCurrentTab] = useState<'store' | 'library' | 'settings'>('store');
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [activeReaderBook, setActiveReaderBook] = useState<Book | null>(null);

  const [preferredGrade, setPreferredGradeState] = useState<GradeLevel>(() => {
    const saved = Number(safeGetItem(GRADE_KEY));
    return ([6, 7, 8, 9, 10, 11, 12].includes(saved) ? saved : 12) as GradeLevel;
  });

  const [preferredStream, setPreferredStreamState] = useState<AcademicStream>(() => {
    return safeGetItem(STREAM_KEY) === 'social' ? 'social' : 'natural';
  });

  const [bookmarkedBookIds, setBookmarkedBookIds] = useState<string[]>(() => readInitialBookmarks());
  const [telegramIdentity] = useState<TelegramIdentity>(() => readTelegramIdentity());

  // Initialize Telegram WebApp viewport cleanly when running inside Telegram
  useEffect(() => {
    try {
      window.Telegram?.WebApp?.ready?.();
      window.Telegram?.WebApp?.expand?.();
    } catch {
      // Safe no-op outside Telegram
    }
  }, []);

  const reloadCatalog = useCallback(async () => {
    setIsLoadingCatalog(true);
    try {
      const loaded = await loadStaticCatalog();
      setBooks(loaded);
    } finally {
      setIsLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void reloadCatalog();
  }, [reloadCatalog]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    safeSetItem(LANG_KEY, lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === 'am' ? 'en' : prev === 'en' ? 'om' : 'am';
      safeSetItem(LANG_KEY, next);
      return next;
    });
  }, []);

  const setPreferredGrade = useCallback((g: GradeLevel) => {
    setPreferredGradeState(g);
    safeSetItem(GRADE_KEY, String(g));
  }, []);

  const setPreferredStream = useCallback((s: AcademicStream) => {
    setPreferredStreamState(s);
    safeSetItem(STREAM_KEY, s);
  }, []);

  const toggleBookmark = useCallback((bookId: string) => {
    setBookmarkedBookIds((prev) => {
      const next = prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [bookId, ...prev];
      safeSetItem(BOOKMARKS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const isBookmarked = useCallback(
    (bookId: string) => bookmarkedBookIds.includes(bookId),
    [bookmarkedBookIds]
  );

  const openReader = useCallback((book: Book) => {
    setActiveReaderBook(book);
  }, []);

  const closeReader = useCallback(() => {
    setActiveReaderBook(null);
  }, []);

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
        reloadCatalog,
        activeReaderBook,
        openReader,
        closeReader,
        preferredGrade,
        setPreferredGrade,
        preferredStream,
        setPreferredStream,
        bookmarkedBookIds,
        isBookmarked,
        toggleBookmark,
        telegramIdentity,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
