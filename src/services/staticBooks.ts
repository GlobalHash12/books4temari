import { Book, Chapter, LanguageCode, QuizQuestion } from '../types';
import {
  cleanCorruptedChars,
  normalizeBook,
  normalizeQuizMap,
} from '../utils/bookHelpers';
import {
  getCachedBookLanguageChapters,
  getCachedBookQuizzes,
  getCachedCatalog,
  setCachedBookLanguageChapters,
  setCachedBookQuizzes,
  setCachedCatalog,
} from './indexedDbCache';

const CATALOG_URL = '/books/catalog.json';

async function fetchJsonSafe<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    // Guard against SPA fallback returning index.html with 200 OK when static files aren't copied yet
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export interface StaticCatalogResult {
  books: Book[];
  source: 'network' | 'cache' | 'empty';
}

/**
 * Load lightweight book metadata from `/books/catalog.json` with IndexedDB caching.
 * Gracefully returns an empty list if `/books/catalog.json` is not present yet in preview.
 */
export async function loadStaticCatalog(): Promise<StaticCatalogResult> {
  const remote = await fetchJsonSafe<unknown>(CATALOG_URL);
  if (Array.isArray(remote)) {
    const normalized = remote
      .filter((item): item is Record<string, any> => Boolean(item && typeof item === 'object'))
      .map((item) => normalizeBook(item));
    await setCachedCatalog(normalized);
    return { books: normalized, source: 'network' };
  }

  const cached = await getCachedCatalog();
  if (cached && cached.books.length > 0) {
    return { books: cached.books, source: 'cache' };
  }

  return { books: [], source: 'empty' };
}

export interface LoadedLanguageChaptersResult {
  chapters: Chapter[];
  effectiveLang: LanguageCode;
  fromCache: boolean;
}

/**
 * Pick the best available language file for a book, falling back cleanly to the first available.
 */
export function resolveBookLanguage(
  book: Book,
  requestedLang: LanguageCode
): LanguageCode {
  const available = Array.isArray(book.availableLanguages) && book.availableLanguages.length > 0
    ? book.availableLanguages
    : (['en', 'am', 'om'] as LanguageCode[]);
  if (available.includes(requestedLang)) return requestedLang;
  return available[0];
}

/**
 * Fetch ONLY the active language file (`/books/<bookId>/<lang>.json`),
 * caching it in IndexedDB for instant offline reloads.
 */
export async function loadBookLanguageChapters(
  book: Book,
  requestedLang: LanguageCode
): Promise<LoadedLanguageChaptersResult> {
  const effectiveLang = resolveBookLanguage(book, requestedLang);

  // 1. Try IndexedDB cache first
  const cached = await getCachedBookLanguageChapters(book.id, effectiveLang);
  if (cached && cached.length > 0) {
    return { chapters: cached, effectiveLang, fromCache: true };
  }

  // 2. Build ordered fallback chain: effectiveLang, then other available languages
  const candidates: LanguageCode[] = [effectiveLang];
  for (const l of book.availableLanguages || []) {
    if (!candidates.includes(l)) candidates.push(l);
  }

  for (const lang of candidates) {
    const cachedAlt =
      lang !== effectiveLang ? await getCachedBookLanguageChapters(book.id, lang) : null;
    if (cachedAlt && cachedAlt.length > 0) {
      return { chapters: cachedAlt, effectiveLang: lang, fromCache: true };
    }

    const url = `/books/${encodeURIComponent(book.id)}/${lang}.json`;
    const payload = await fetchJsonSafe<{ chapters?: unknown } | unknown[]>(url);
    const rawList: unknown[] | null = Array.isArray(payload)
      ? payload
      : payload && typeof payload === 'object' && Array.isArray((payload as any).chapters)
      ? ((payload as any).chapters as unknown[])
      : null;

    if (rawList) {
      const chapters: Chapter[] = rawList
        .filter((ch: unknown): ch is Record<string, any> => Boolean(ch && typeof ch === 'object'))
        .map((ch: Record<string, any>, idx: number): Chapter => {
          const titleStr =
            typeof ch.title === 'string'
              ? cleanCorruptedChars(ch.title)
              : ch.title && typeof ch.title === 'object'
              ? cleanCorruptedChars(
                  String(ch.title[lang] || ch.title.en || ch.title.am || ch.title.om || '')
                )
              : cleanCorruptedChars(String(ch.titleEn || ch.titleAm || ch.titleOm || `Chapter ${idx + 1}`));
          const contentStr =
            typeof ch.content === 'string'
              ? cleanCorruptedChars(ch.content)
              : ch.content && typeof ch.content === 'object'
              ? cleanCorruptedChars(
                  String(ch.content[lang] || ch.content.en || ch.content.am || ch.content.om || '')
                )
              : '';

          return {
            id: String(ch.id || `ch-${idx + 1}`),
            chapterNumber: Number(ch.chapterNumber) || idx + 1,
            title: titleStr,
            content: contentStr,
            readingMinutes:
              typeof ch.readingMinutes === 'number' && Number.isFinite(ch.readingMinutes)
                ? ch.readingMinutes
                : undefined,
          };
        })
        .sort((a: Chapter, b: Chapter) => a.chapterNumber - b.chapterNumber);

      await setCachedBookLanguageChapters(book.id, lang, chapters);
      return { chapters, effectiveLang: lang, fromCache: false };
    }
  }

  return { chapters: [], effectiveLang, fromCache: false };
}

/**
 * Fetch `/books/<bookId>/quizzes.json` ONLY when `book.quizCount > 0`,
 * caching the full trilingual quiz bank in IndexedDB.
 */
export async function loadBookQuizzes(
  book: Book
): Promise<Record<string, QuizQuestion[]>> {
  if ((book.quizCount || 0) <= 0) return {};

  const cached = await getCachedBookQuizzes(book.id);
  if (cached) return cached;

  const url = `/books/${encodeURIComponent(book.id)}/quizzes.json`;
  const payload = await fetchJsonSafe<unknown>(url);
  if (!payload) return {};

  const quizMap = normalizeQuizMap(payload);
  if (Object.keys(quizMap).length > 0) {
    await setCachedBookQuizzes(book.id, quizMap);
  }
  return quizMap;
}
