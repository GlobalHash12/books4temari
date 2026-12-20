import {
  AcademicStream,
  Book,
  Chapter,
  GradeLevel,
  LanguageCode,
  MaterialType,
  MultilingualText,
} from '../types';

const DEFAULT_ACCENTS: Record<string, string> = {
  math: 'from-blue-600 to-indigo-800',
  math_natural: 'from-blue-600 to-indigo-800',
  math_social: 'from-indigo-600 to-blue-900',
  physics: 'from-sky-600 to-blue-800',
  chemistry: 'from-teal-600 to-emerald-800',
  biology: 'from-emerald-600 to-green-800',
  general_science: 'from-emerald-600 to-teal-800',
  environmental_science: 'from-emerald-600 to-teal-800',
  english: 'from-amber-600 to-yellow-800',
  amharic: 'from-rose-600 to-red-800',
  afaan_oromoo: 'from-green-600 to-emerald-800',
  history: 'from-orange-700 to-amber-900',
  geography: 'from-lime-600 to-emerald-800',
  economics: 'from-emerald-700 to-teal-900',
  citizenship: 'from-purple-600 to-violet-800',
  social_studies: 'from-orange-600 to-red-800',
  it: 'from-cyan-600 to-blue-800',
  business: 'from-violet-700 to-purple-900',
  sat: 'from-amber-600 to-orange-800',
};

/**
 * Cleanly strip leftover `- Phase-1`, `-Phase-1`, `_Phase_1`, `- Phase 1`, `_Phase 1`
 * suffixes (case-insensitive) from titles and subtitles.
 */
export function stripPhase1Suffix(input: string | undefined | null): string {
  if (!input) return '';
  return String(input)
    .replace(/\uFFFD/g, '')
    .replace(/\s*[-–—_]\s*phase[\s\-_]*1(?=\s*$|\s*[|:(\[,.)])/gi, '')
    .replace(/\s*[-–—_]\s*phase[\s\-_]*1\b/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s*[-–—_]\s*$/, '')
    .trim();
}

export function getMultilingualText(
  textObj: MultilingualText | string | undefined | null,
  lang: LanguageCode,
  fallback = ''
): string {
  if (!textObj) return fallback;
  if (typeof textObj === 'string') return textObj;
  return textObj[lang] || textObj.am || textObj.en || textObj.om || fallback;
}

export function getBookTitle(book: Book | null | undefined, lang: LanguageCode): string {
  if (!book) return '';
  const raw = getMultilingualText(book.titles, lang, '');
  return stripPhase1Suffix(raw) || book.id;
}

export function getBookSubtitle(book: Book | null | undefined, lang: LanguageCode): string {
  if (!book) return '';
  return stripPhase1Suffix(getMultilingualText(book.subtitles, lang, ''));
}

export function getBookSubject(book: Book | null | undefined, lang: LanguageCode): string {
  if (!book) return '';
  if (lang === 'om') return book.subjectOm || book.subjectEn || book.subjectAm || '';
  if (lang === 'en') return book.subjectEn || book.subjectAm || book.subjectOm || '';
  return book.subjectAm || book.subjectEn || book.subjectOm || '';
}

export function getBookCover(book: Book | null | undefined): string | undefined {
  if (!book || !book.coverUrl) return undefined;
  const trimmed = book.coverUrl.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getChapterTitle(chapter: Chapter | null | undefined, lang: LanguageCode): string {
  if (!chapter) return '';
  if (typeof chapter.title === 'string') {
    return stripPhase1Suffix(chapter.title);
  }
  if (chapter.title && typeof chapter.title === 'object') {
    return stripPhase1Suffix(getMultilingualText(chapter.title, lang, ''));
  }
  const fallback =
    lang === 'en'
      ? chapter.titleEn || chapter.titleAm || chapter.titleOm
      : lang === 'om'
      ? chapter.titleOm || chapter.titleEn || chapter.titleAm
      : chapter.titleAm || chapter.titleEn || chapter.titleOm;
  return stripPhase1Suffix(fallback || '');
}

export function getChapterContent(chapter: Chapter | null | undefined, lang: LanguageCode): string {
  if (!chapter) return '';
  return getMultilingualText(chapter.content, lang, '');
}

export function getBookChapterCount(book: Book | null | undefined): number {
  if (!book) return 0;
  return Number(book.chaptersCount) || 0;
}

export function getBookQuizCount(book: Book | null | undefined): number {
  if (!book) return 0;
  return Number(book.quizCount) || 0;
}

export function normalizeGrade(rawGrade: unknown): GradeLevel {
  if (typeof rawGrade === 'number' && [6, 7, 8, 9, 10, 11, 12].includes(rawGrade)) {
    return rawGrade as GradeLevel;
  }
  if (typeof rawGrade === 'string') {
    const match = rawGrade.match(/\b(10|11|12|6|7|8|9)\b/) || rawGrade.match(/(10|11|12|6|7|8|9)/);
    if (match) {
      return Number(match[1]) as GradeLevel;
    }
  }
  return 12;
}

export function normalizeMaterialType(rawType: unknown): MaterialType {
  if (rawType === 'exam_prep' || rawType === 'ExamPrep') return 'exam_prep';
  return 'textbook';
}

export function normalizeStream(rawStream: unknown): AcademicStream | null {
  if (!rawStream || typeof rawStream !== 'string') return null;
  const lower = rawStream.toLowerCase();
  if (lower.includes('social')) return 'social';
  if (lower.includes('natural')) return 'natural';
  return null;
}

function normalizeAvailableLanguages(raw: unknown): LanguageCode[] {
  if (Array.isArray(raw)) {
    const valid = raw.filter(
      (item): item is LanguageCode => item === 'am' || item === 'en' || item === 'om'
    );
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  return ['en', 'am'];
}

export function normalizeCatalogBook(raw: Record<string, any>): Book {
  const grade = normalizeGrade(raw.grade);
  const materialType = normalizeMaterialType(raw.materialType);
  const stream = grade === 11 || grade === 12 ? normalizeStream(raw.stream) : null;
  const subjectKey = String(raw.subjectKey || 'general').trim();

  const rawTitles = raw.titles || raw.title || {};
  const titleEn = stripPhase1Suffix(
    typeof rawTitles === 'string'
      ? rawTitles
      : rawTitles.en || raw.titleEn || rawTitles.am || raw.titleAm || ''
  );
  const titleAm = stripPhase1Suffix(
    typeof rawTitles === 'string'
      ? rawTitles
      : rawTitles.am || raw.titleAm || rawTitles.en || raw.titleEn || ''
  );
  const titleOm = stripPhase1Suffix(
    typeof rawTitles === 'string' ? rawTitles : rawTitles.om || raw.titleOm || ''
  );

  const rawSubs = raw.subtitles || raw.subtitle || {};
  const subEn = stripPhase1Suffix(
    typeof rawSubs === 'string'
      ? rawSubs
      : rawSubs.en || raw.subtitleEn || raw.synopsis || ''
  );
  const subAm = stripPhase1Suffix(
    typeof rawSubs === 'string'
      ? rawSubs
      : rawSubs.am || raw.subtitleAm || raw.synopsis || ''
  );
  const subOm = stripPhase1Suffix(
    typeof rawSubs === 'string' ? rawSubs : rawSubs.om || raw.subtitleOm || ''
  );

  const chaptersCount = Number(raw.chaptersCount ?? raw.chapterCount ?? 0) || 0;
  const quizCount = Number(raw.quizCount ?? 0) || 0;
  const examHub =
    materialType === 'exam_prep'
      ? grade === 6
        ? 'grade_6_regional'
        : grade === 8
        ? 'grade_8_ministry'
        : 'grade_12_entrance'
      : undefined;

  return {
    id: String(raw.id || ''),
    grade,
    stream,
    subjectKey,
    subjectEn: String(raw.subjectEn || '').trim(),
    subjectAm: String(raw.subjectAm || '').trim(),
    subjectOm: String(raw.subjectOm || '').trim(),
    materialType,
    examHub,
    examYear: raw.examYear ? String(raw.examYear) : null,
    author: String(raw.author || 'Ministry of Education').trim(),
    edition: String(raw.edition || raw.curriculumEdition || '2017 ዓ.ም New Curriculum').trim(),
    coverUrl: typeof raw.coverUrl === 'string' ? raw.coverUrl.trim() : '',
    accentColor:
      typeof raw.accentColor === 'string' && raw.accentColor.trim()
        ? raw.accentColor.trim()
        : DEFAULT_ACCENTS[subjectKey] || 'from-slate-700 to-indigo-900',
    availableLanguages: normalizeAvailableLanguages(raw.availableLanguages),
    titles: {
      en: titleEn || titleAm || String(raw.id || 'Book'),
      am: titleAm || titleEn || String(raw.id || 'Book'),
      om: titleOm,
    },
    subtitles: {
      en: subEn,
      am: subAm,
      om: subOm,
    },
    chaptersCount,
    quizCount,
    totalPages: Number(raw.totalPages) || Math.max(1, chaptersCount) * 35,
  };
}

export function normalizeChapters(rawChaptersInput: unknown): Chapter[] {
  const rawChapters: any[] = Array.isArray(rawChaptersInput) ? rawChaptersInput : [];
  return rawChapters
    .map((ch, index) => {
      const cleanedTitle =
        typeof ch?.title === 'string'
          ? stripPhase1Suffix(ch.title)
          : ch?.title && typeof ch.title === 'object'
          ? {
              en: stripPhase1Suffix(ch.title.en || ch.titleEn || ''),
              am: stripPhase1Suffix(ch.title.am || ch.titleAm || ''),
              om: stripPhase1Suffix(ch.title.om || ch.titleOm || ''),
            }
          : stripPhase1Suffix(ch?.titleEn || ch?.titleAm || ch?.titleOm || `Chapter ${index + 1}`);

      return {
        id: String(ch?.id || `ch-${index + 1}`),
        chapterNumber: Number(ch?.chapterNumber) || index + 1,
        title: cleanedTitle,
        titleAm: ch?.titleAm ? stripPhase1Suffix(ch.titleAm) : undefined,
        titleEn: ch?.titleEn ? stripPhase1Suffix(ch.titleEn) : undefined,
        titleOm: ch?.titleOm ? stripPhase1Suffix(ch.titleOm) : undefined,
        readingMinutes:
          typeof ch?.readingMinutes === 'number' && Number.isFinite(ch.readingMinutes)
            ? ch.readingMinutes
            : undefined,
        content: ch?.content ?? '',
        quiz: Array.isArray(ch?.quiz) ? ch.quiz : [],
      } as Chapter;
    })
    .sort((a, b) => a.chapterNumber - b.chapterNumber);
}
