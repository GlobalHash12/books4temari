import {
  AcademicStream,
  Book,
  Chapter,
  GradeLevel,
  LanguageCode,
  MaterialType,
  MultilingualText,
  QuizQuestion,
} from '../types';
import { getSubjectsForGradeAndStream } from '../data/curriculum';

const ACCENT_PALETTE = [
  'from-blue-600 to-indigo-800',
  'from-emerald-600 to-teal-800',
  'from-amber-600 to-orange-800',
  'from-sky-600 to-blue-800',
  'from-purple-600 to-indigo-900',
  'from-rose-600 to-red-800',
  'from-teal-600 to-cyan-800',
];

/**
 * Replace corrupted Unicode replacement characters with a hyphen.
 */
export function cleanCorruptedChars(value: string): string {
  return value.replace(/\uFFFD/g, '-');
}

/**
 * Clean book titles by replacing `\uFFFD` with `-` and stripping trailing
 * "- Phase-1", "-Phase-1", "_Phase_1", " Phase 1" (case-insensitive).
 */
export function cleanBookTitle(value: unknown): string {
  if (typeof value !== 'string') return '';
  return cleanCorruptedChars(value)
    .replace(/\s*(?:[-–—_]+\s*phase[-_ ]*1|\bphase[-_ ]*1)\s*$/i, '')
    .trim();
}

export function cleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return cleanCorruptedChars(value);
}

/**
 * Recursively clean `\uFFFD` inside any string values (preserves quiz structure intact).
 */
export function deepCleanStrings<T>(input: T): T {
  if (typeof input === 'string') {
    return cleanCorruptedChars(input) as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => deepCleanStrings(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = deepCleanStrings(v);
      }
    }
    return out as T;
  }
  return input;
}

export function getMultilingualText(
  textObj: MultilingualText | string | undefined | null,
  lang: LanguageCode,
  fallback = ''
): string {
  if (!textObj) return fallback;
  if (typeof textObj === 'string') return cleanCorruptedChars(textObj);
  const picked = textObj[lang] || textObj.am || textObj.en || textObj.om || fallback;
  return cleanCorruptedChars(picked);
}

export function getBookTitle(book: Book | null | undefined, lang: LanguageCode): string {
  if (!book) return '';
  const raw =
    lang === 'en'
      ? book.title?.en || book.titleEn || book.titleAm || book.titleOm || ''
      : lang === 'om'
      ? book.title?.om || book.titleOm || book.titleEn || book.titleAm || ''
      : book.title?.am || book.titleAm || book.titleEn || book.titleOm || '';
  return cleanBookTitle(raw);
}

export function getBookSubtitle(book: Book | null | undefined, lang: LanguageCode): string {
  if (!book) return '';
  const raw =
    lang === 'en'
      ? book.subtitle?.en || book.subtitleEn || book.subtitleAm || ''
      : lang === 'om'
      ? book.subtitle?.om || book.subtitleOm || book.subtitleEn || book.subtitleAm || ''
      : book.subtitle?.am || book.subtitleAm || book.subtitleEn || '';
  return cleanCorruptedChars(raw);
}

export function getBookCover(book: Book | null | undefined): string | undefined {
  if (!book) return undefined;
  const candidate = book.coverUrl || book.coverImage;
  return candidate && candidate.trim().length > 0 ? candidate.trim() : undefined;
}

export function getChapterTitle(chapter: Chapter | null | undefined, lang: LanguageCode): string {
  if (!chapter) return '';
  if (typeof chapter.title === 'string') return cleanCorruptedChars(chapter.title);
  if (chapter.title && typeof chapter.title === 'object') {
    const t = getMultilingualText(chapter.title, lang);
    if (t) return t;
  }
  const fallback =
    lang === 'en'
      ? chapter.titleEn || chapter.titleAm || chapter.titleOm || ''
      : lang === 'om'
      ? chapter.titleOm || chapter.titleEn || chapter.titleAm || ''
      : chapter.titleAm || chapter.titleEn || chapter.titleOm || '';
  return cleanCorruptedChars(fallback);
}

export function getChapterContent(chapter: Chapter | null | undefined, lang: LanguageCode): string {
  if (!chapter) return '';
  return getMultilingualText(chapter.content, lang, '');
}

export function getBookChapterCount(book: Book | null | undefined): number {
  if (!book) return 0;
  return typeof book.chaptersCount === 'number' ? book.chaptersCount : 0;
}

export function getBookQuizCount(book: Book | null | undefined): number {
  if (!book) return 0;
  return typeof book.quizCount === 'number' ? book.quizCount : 0;
}

export function normalizeGrade(rawGrade: unknown): GradeLevel {
  if (typeof rawGrade === 'number' && [6, 7, 8, 9, 10, 11, 12].includes(rawGrade)) {
    return rawGrade as GradeLevel;
  }
  if (typeof rawGrade === 'string') {
    const match = rawGrade.match(/\b(10|11|12|6|7|8|9)\b/);
    if (match) return Number(match[1]) as GradeLevel;
    const ethiopicMatch = rawGrade.match(/(10|11|12|6|7|8|9)/);
    if (ethiopicMatch) return Number(ethiopicMatch[1]) as GradeLevel;
  }
  return 12;
}

export function normalizeMaterialType(rawType: unknown): MaterialType {
  if (rawType === 'exam_prep' || rawType === 'ExamPrep') return 'exam_prep';
  return 'textbook';
}

export function normalizeStream(rawStream: unknown): AcademicStream | undefined {
  if (!rawStream || typeof rawStream !== 'string') return undefined;
  const lower = rawStream.toLowerCase();
  if (lower.includes('social')) return 'social';
  if (lower.includes('natural')) return 'natural';
  return undefined;
}

function pickAccentColor(id: string, subjectKey: string): string {
  let hash = 0;
  const seed = `${id}:${subjectKey}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % ACCENT_PALETTE.length;
  }
  return ACCENT_PALETTE[Math.abs(hash) % ACCENT_PALETTE.length];
}

function resolveSubjectNames(
  grade: GradeLevel,
  stream: AcademicStream | undefined,
  subjectKey: string
): { am: string; en: string } {
  const list = getSubjectsForGradeAndStream(grade, stream);
  const found = list.find((s) => s.key === subjectKey);
  if (found) return { am: found.nameAm, en: found.nameEn };
  const pretty = subjectKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return { am: pretty, en: pretty };
}

/**
 * Normalize a static catalog entry from `/books/catalog.json`
 * (also tolerant of `title`/`subtitle` or flat `titleAm`/`titleEn`/`titleOm` shapes).
 */
export function normalizeBook(raw: Record<string, any>): Book {
  const id = String(raw.id || '').trim() || `book-${Math.random().toString(36).slice(2, 8)}`;

  const titlesObj =
    raw.titles && typeof raw.titles === 'object'
      ? (raw.titles as Record<string, unknown>)
      : raw.title && typeof raw.title === 'object'
      ? (raw.title as Record<string, unknown>)
      : {};

  const subtitlesObj =
    raw.subtitles && typeof raw.subtitles === 'object'
      ? (raw.subtitles as Record<string, unknown>)
      : raw.subtitle && typeof raw.subtitle === 'object'
      ? (raw.subtitle as Record<string, unknown>)
      : {};

  const titleAm =
    cleanBookTitle(titlesObj.am) ||
    cleanBookTitle(raw.titleAm) ||
    cleanBookTitle(titlesObj.en) ||
    cleanBookTitle(raw.titleEn) ||
    'Untitled Book';
  const titleEn =
    cleanBookTitle(titlesObj.en) ||
    cleanBookTitle(raw.titleEn) ||
    titleAm;
  const titleOm =
    cleanBookTitle(titlesObj.om) ||
    cleanBookTitle(raw.titleOm) ||
    '';

  const subtitleAm = cleanText(subtitlesObj.am || raw.subtitleAm || raw.synopsis || '').trim();
  const subtitleEn = cleanText(subtitlesObj.en || raw.subtitleEn || subtitleAm || '').trim();
  const subtitleOm = cleanText(subtitlesObj.om || raw.subtitleOm || '').trim();

  const grade = normalizeGrade(raw.grade);
  const materialType = normalizeMaterialType(raw.materialType);
  const stream = grade === 11 || grade === 12 ? normalizeStream(raw.stream) : undefined;
  const subjectKey = String(raw.subjectKey || raw.subject || 'general')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

  const resolvedSubj = resolveSubjectNames(grade, stream, subjectKey);

  const validLangs: LanguageCode[] = Array.isArray(raw.availableLanguages)
    ? raw.availableLanguages.filter((l: unknown): l is LanguageCode =>
        l === 'en' || l === 'am' || l === 'om'
      )
    : ['en', 'am', 'om'];

  const coverUrl =
    typeof raw.coverUrl === 'string' && raw.coverUrl.trim()
      ? raw.coverUrl.trim()
      : typeof raw.coverImage === 'string' && raw.coverImage.trim()
      ? raw.coverImage.trim()
      : undefined;

  const edition = cleanText(raw.edition || raw.curriculumEdition || '2017 ዓ.ም አዲስ እትም').trim();

  return {
    id,
    titleAm,
    titleEn,
    titleOm,
    title: { am: titleAm, en: titleEn, om: titleOm },
    subtitleAm,
    subtitleEn,
    subtitleOm,
    subtitle: { am: subtitleAm, en: subtitleEn, om: subtitleOm },
    grade,
    materialType,
    stream,
    subjectKey,
    subjectAm: cleanText(raw.subjectAm || resolvedSubj.am),
    subjectEn: cleanText(raw.subjectEn || resolvedSubj.en),
    subject: cleanText(raw.subject || resolvedSubj.en),
    examHub:
      raw.examHub ||
      (materialType === 'exam_prep'
        ? grade === 6
          ? 'grade_6_regional'
          : grade === 8
          ? 'grade_8_ministry'
          : 'grade_12_entrance'
        : undefined),
    examYear: raw.examYear,
    coverUrl,
    coverImage: coverUrl,
    accentColor: raw.accentColor || pickAccentColor(id, subjectKey),
    author: cleanText(raw.author || 'የትምህርት ሚኒስቴር (Ministry of Education)').trim(),
    curriculumEdition: edition,
    edition,
    chaptersCount: Number(raw.chaptersCount ?? raw.chapterCount) || 0,
    quizCount: Number(raw.quizCount) || 0,
    availableLanguages: validLangs.length > 0 ? validLangs : ['en'],
    isSample: Boolean(raw.isSample),
  };
}

export function normalizeQuizMap(
  raw: unknown
): Record<string, QuizQuestion[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const cleaned = deepCleanStrings(raw as Record<string, unknown>);
  const result: Record<string, QuizQuestion[]> = {};
  for (const [chId, qArr] of Object.entries(cleaned)) {
    if (Array.isArray(qArr)) {
      result[chId] = qArr as QuizQuestion[];
    }
  }
  return result;
}
