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
  titleAm?: string;
  titleEn?: string;
  titleOm?: string;
  title: MultilingualText | string;
  content: string | MultilingualText;
  quiz?: QuizQuestion[];
  readingMinutes?: number;
}

export interface StaticCatalogBook {
  id: string;
  coverUrl?: string | null;
  grade: GradeLevel;
  stream?: AcademicStream | null;
  subjectKey: string;
  materialType: MaterialType;
  titles?: Partial<MultilingualText>;
  subtitles?: Partial<MultilingualText>;
  author?: string;
  edition?: string;
  chaptersCount?: number;
  quizCount?: number;
  availableLanguages?: LanguageCode[];
}

export interface Book {
  id: string;
  titleAm: string;
  titleEn: string;
  titleOm?: string;
  title: MultilingualText;
  subtitleAm: string;
  subtitleEn: string;
  subtitleOm?: string;
  subtitle: MultilingualText;
  grade: GradeLevel;
  materialType: MaterialType;
  stream?: AcademicStream;
  subjectKey: string;
  subjectAm: string;
  subjectEn: string;
  subject?: string;
  examHub?: ExamHub;
  examYear?: string;
  coverUrl?: string;
  coverImage?: string;
  accentColor: string;
  author: string;
  curriculumEdition: string;
  edition?: string;
  chaptersCount: number;
  quizCount: number;
  availableLanguages: LanguageCode[];
  isSample?: boolean;
}

export interface ReaderProfile {
  name: string;
  grade: GradeLevel;
  stream: AcademicStream;
  savedBookIds: string[];
  recentBookIds: string[];
  telegramUsername?: string;
  telegramId?: number;
}
