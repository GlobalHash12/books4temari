import { Book, Chapter, LanguageCode, QuizQuestion } from '../types';

const DB_NAME = 'books4temari_static_cache_v2';
const DB_VERSION = 2;
const STORE_META = 'catalog_meta';
const STORE_LANG_CHAPTERS = 'book_lang_chapters';
const STORE_QUIZZES = 'book_quizzes';

const CATALOG_KEY = 'catalog_v1';

interface CachedCatalogRecord {
  key: string;
  books: Book[];
  cachedAt: number;
}

interface CachedLangChaptersRecord {
  key: string;
  bookId: string;
  lang: LanguageCode;
  chapters: Chapter[];
  cachedAt: number;
}

interface CachedQuizzesRecord {
  bookId: string;
  quizzes: Record<string, QuizQuestion[]>;
  cachedAt: number;
}

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || !('indexedDB' in window)) {
        resolve(null);
        return;
      }
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_LANG_CHAPTERS)) {
          db.createObjectStore(STORE_LANG_CHAPTERS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_QUIZZES)) {
          db.createObjectStore(STORE_QUIZZES, { keyPath: 'bookId' });
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedCatalog(): Promise<CachedCatalogRecord | null> {
  try {
    const db = await openDatabase();
    if (!db) return null;
    return await new Promise<CachedCatalogRecord | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_META, 'readonly');
        const req = tx.objectStore(STORE_META).get(CATALOG_KEY);
        req.onsuccess = () => {
          const val = req.result as CachedCatalogRecord | undefined;
          resolve(val && Array.isArray(val.books) ? val : null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } catch {
    return null;
  }
}

export async function setCachedCatalog(books: Book[]): Promise<void> {
  try {
    const db = await openDatabase();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_META, 'readwrite');
        tx.objectStore(STORE_META).put({
          key: CATALOG_KEY,
          books,
          cachedAt: Date.now(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Non-fatal
  }
}

export async function getCachedBookLanguageChapters(
  bookId: string,
  lang: LanguageCode
): Promise<Chapter[] | null> {
  if (!bookId) return null;
  try {
    const db = await openDatabase();
    if (!db) return null;
    const key = `${bookId}_${lang}`;
    return await new Promise<Chapter[] | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_LANG_CHAPTERS, 'readonly');
        const req = tx.objectStore(STORE_LANG_CHAPTERS).get(key);
        req.onsuccess = () => {
          const val = req.result as CachedLangChaptersRecord | undefined;
          resolve(val && Array.isArray(val.chapters) ? val.chapters : null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } catch {
    return null;
  }
}

export async function setCachedBookLanguageChapters(
  bookId: string,
  lang: LanguageCode,
  chapters: Chapter[]
): Promise<void> {
  if (!bookId) return;
  try {
    const db = await openDatabase();
    if (!db) return;
    const record: CachedLangChaptersRecord = {
      key: `${bookId}_${lang}`,
      bookId,
      lang,
      chapters,
      cachedAt: Date.now(),
    };
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_LANG_CHAPTERS, 'readwrite');
        tx.objectStore(STORE_LANG_CHAPTERS).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Non-fatal
  }
}

export async function getCachedBookQuizzes(
  bookId: string
): Promise<Record<string, QuizQuestion[]> | null> {
  if (!bookId) return null;
  try {
    const db = await openDatabase();
    if (!db) return null;
    return await new Promise<Record<string, QuizQuestion[]> | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_QUIZZES, 'readonly');
        const req = tx.objectStore(STORE_QUIZZES).get(bookId);
        req.onsuccess = () => {
          const val = req.result as CachedQuizzesRecord | undefined;
          resolve(val && val.quizzes && typeof val.quizzes === 'object' ? val.quizzes : null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } catch {
    return null;
  }
}

export async function setCachedBookQuizzes(
  bookId: string,
  quizzes: Record<string, QuizQuestion[]>
): Promise<void> {
  if (!bookId) return;
  try {
    const db = await openDatabase();
    if (!db) return;
    const record: CachedQuizzesRecord = {
      bookId,
      quizzes,
      cachedAt: Date.now(),
    };
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_QUIZZES, 'readwrite');
        tx.objectStore(STORE_QUIZZES).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Non-fatal
  }
}

export async function clearAllIndexedDbCache(): Promise<void> {
  try {
    if (typeof window === 'undefined' || !('indexedDB' in window)) return;
    await new Promise<void>((resolve) => {
      const req = window.indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
  } catch {
    // Non-fatal
  }
}
