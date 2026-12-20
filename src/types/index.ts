export type Language = 'am' | 'en' | 'om';
export type LanguageCode = 'en' | 'am' | 'om';

export interface MultilingualText {
  en: string;
  am: string;
  om: string;
}

export interface QuizQuestion {
  id: number;
  tier?: 'Tier 1' | 'Tier 2' | 'Tier 3';
  question: MultilingualText | string;
  options: {
    A: MultilingualText | string;
    B: MultilingualText | string;
    C: MultilingualText | string;
    D: MultilingualText | string;
  };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation: MultilingualText | string;
}

export type GradeLevel = 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type MaterialType = 'textbook' | 'exam_prep';

export type AcademicStream = 'natural' | 'social';

export type ExamHub = 'grade_6_regional' | 'grade_8_ministry' | 'grade_12_entrance';

export interface Chapter {
  id: string;
  chapterNumber: number;
  title: string | MultilingualText;
  titleAm?: string;
  titleEn?: string;
  titleOm?: string;
  readingMinutes?: number;
  content: string | MultilingualText;
  quiz?: QuizQuestion[];
}

export interface Book {
  id: string;
  grade: GradeLevel;
  stream?: AcademicStream | null;
  subjectKey: string;
  subjectEn: string;
  subjectAm: string;
  subjectOm?: string;
  materialType: MaterialType;
  examHub?: ExamHub;
  examYear?: string | null;
  author: string;
  edition: string;
  coverUrl?: string;
  accentColor: string;
  availableLanguages: LanguageCode[];
  titles: MultilingualText;
  subtitles: MultilingualText;
  chaptersCount: number;
  quizCount: number;
  totalPages: number;
}

export interface CatalogPayload {
  books: Book[];
}

export interface BookLanguagePayload {
  chapters: Chapter[];
}

export interface ReaderPreferences {
  grade: GradeLevel;
  stream: AcademicStream;
  bookmarkedBookIds: string[];
}
