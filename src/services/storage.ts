import { Book, Chapter, LanguageCode } from '../types';
import { normalizeCatalogBook, normalizeChapters } from '../utils/bookHelpers';
import {
  getCachedBookLang,
  getCachedCatalog,
  setCachedBookLang,
  setCachedCatalog,
} from './indexedDbCache';

const CATALOG_URL = '/books/catalog.json';

/**
 * Load the static book catalog from `/books/catalog.json` with IndexedDB fallback
 * in `books4temari_cache` so the app works reliably offline after first load.
 */
export async function loadStaticCatalog(): Promise<Book[]> {
  try {
    const res = await fetch(CATALOG_URL, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Catalog returned HTTP ${res.status}`);
    }
    const payload = await res.json();
    const rawList: any[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.books)
      ? payload.books
      : [];

    const normalized = rawList
      .filter((item) => item && typeof item === 'object')
      .map((item) => normalizeCatalogBook(item));

    if (normalized.length > 0) {
      void setCachedCatalog(normalized);
    }
    return normalized;
  } catch (err) {
    console.warn('Static catalog fetch failed, checking IndexedDB cache:', err);
    const cached = await getCachedCatalog();
    if (cached && cached.books.length > 0) {
      return cached.books.map((item) => normalizeCatalogBook(item));
    }
    return [];
  }
}

export interface LoadedBookLanguageResult {
  chapters: Chapter[];
  lang: LanguageCode;
  fromCache: boolean;
}

/**
 * Fetch ONLY `/books/<bookId>/<lang>.json` for the requested language (falling back
 * cleanly to the book's first available language if missing), cached in IndexedDB.
 */
export async function loadBookLanguageChapters(
  book: Book,
  requestedLang: LanguageCode
): Promise<LoadedBookLanguageResult> {
  const available =
    Array.isArray(book.availableLanguages) && book.availableLanguages.length > 0
      ? book.availableLanguages
      : (['en', 'am', 'om'] as LanguageCode[]);

  // Try requested language first if supported, then fallback order
  const candidateOrder: LanguageCode[] = [];
  if (available.includes(requestedLang)) {
    candidateOrder.push(requestedLang);
  }
  for (const l of available) {
    if (!candidateOrder.includes(l)) {
      candidateOrder.push(l);
    }
  }

  // 1. Check IndexedDB first for instant offline/repeat loading
  const primaryLang = candidateOrder[0];
  const cachedPrimary = await getCachedBookLang(book.id, primaryLang);
  if (cachedPrimary && cachedPrimary.chapters.length > 0) {
    return {
      chapters: cachedPrimary.chapters,
      lang: primaryLang,
      fromCache: true,
    };
  }

  // 2. Fetch static per-language JSON from `/books/<bookId>/<lang>.json`
  let lastError: unknown = null;
  for (const lang of candidateOrder) {
    const cached = await getCachedBookLang(book.id, lang);
    if (cached && cached.chapters.length > 0) {
      return { chapters: cached.chapters, lang, fromCache: true };
    }

    try {
      const url = `/books/${encodeURIComponent(book.id)}/${lang}.json`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status} for ${url}`);
        continue;
      }
      const data = await res.json();
      const rawChapters = Array.isArray(data)
        ? data
        : Array.isArray(data?.chapters)
        ? data.chapters
        : [];
      const chapters = normalizeChapters(rawChapters);
      void setCachedBookLang(book.id, lang, chapters);
      return {
        chapters,
        lang,
        fromCache: false,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to load book content. Please check your internet connection.');
}
