import { Book, Chapter, LanguageCode } from '../types';

const DB_NAME = 'books4temari_cache';
const DB_VERSION = 1;
const STORE_CATALOG = 'catalog';
const STORE_LANG_PACKS = 'book_lang_packs';
const CATALOG_KEY = 'master_catalog_v1';

export interface CachedLangPack {
  key: string; // `${bookId}::${lang}`
  bookId: string;
  lang: LanguageCode;
  chapters: Chapter[];
  cachedAt: number;
}

export interface CachedCatalogRecord {
  key: string;
  books: Book[];
  cachedAt: number;
}

function buildLangPackKey(bookId: string, lang: LanguageCode): string {
  return `${bookId}::${lang}`;
}

function openCacheDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || !('indexedDB' in window)) {
        resolve(null);
        return;
      }
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_CATALOG)) {
          db.createObjectStore(STORE_CATALOG, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_LANG_PACKS)) {
          db.createObjectStore(STORE_LANG_PACKS, { keyPath: 'key' });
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
    const db = await openCacheDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_CATALOG, 'readonly');
        const req = tx.objectStore(STORE_CATALOG).get(CATALOG_KEY);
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
    const db = await openCacheDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_CATALOG, 'readwrite');
        tx.objectStore(STORE_CATALOG).put({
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
    // Ignore IndexedDB errors cleanly
  }
}

export async function getCachedBookLang(
  bookId: string,
  lang: LanguageCode
): Promise<CachedLangPack | null> {
  if (!bookId) return null;
  try {
    const db = await openCacheDb();
    if (!db) return null;
    const key = buildLangPackKey(bookId, lang);
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_LANG_PACKS, 'readonly');
        const req = tx.objectStore(STORE_LANG_PACKS).get(key);
        req.onsuccess = () => {
          const val = req.result as CachedLangPack | undefined;
          resolve(val && Array.isArray(val.chapters) ? val : null);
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

export async function setCachedBookLang(
  bookId: string,
  lang: LanguageCode,
  chapters: Chapter[]
): Promise<void> {
  if (!bookId) return;
  try {
    const db = await openCacheDb();
    if (!db) return;
    const key = buildLangPackKey(bookId, lang);
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_LANG_PACKS, 'readwrite');
        const record: CachedLangPack = {
          key,
          bookId,
          lang,
          chapters,
          cachedAt: Date.now(),
        };
        tx.objectStore(STORE_LANG_PACKS).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Ignore IndexedDB errors cleanly
  }
}

export async function listCachedBookIds(): Promise<string[]> {
  try {
    const db = await openCacheDb();
    if (!db) return [];
    return await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_LANG_PACKS, 'readonly');
        const req = tx.objectStore(STORE_LANG_PACKS).getAll();
        req.onsuccess = () => {
          const rows = (req.result as CachedLangPack[]) || [];
          resolve(Array.from(new Set(rows.map((r) => r.bookId).filter(Boolean))));
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  } catch {
    return [];
  }
}

export async function clearBooks4TemariCache(): Promise<void> {
  try {
    if (typeof window === 'undefined' || !('indexedDB' in window)) return;
    await new Promise<void>((resolve) => {
      try {
        const req = window.indexedDB.deleteDatabase(DB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      } catch {
        resolve();
      }
    });
  } catch {
    // Ignore
  }
}

export const clearAllIndexedDbCache = clearBooks4TemariCache;
