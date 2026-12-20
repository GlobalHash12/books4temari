import { GradeLevel, AcademicStream, ExamHub } from '../types';

export interface SubjectDef {
  key: string;
  nameAm: string;
  nameEn: string;
  nameOm?: string;
  icon: string;
  color: string;
}

export const GRADES: { level: GradeLevel; labelAm: string; labelEn: string }[] = [
  { level: 6, labelAm: '6ኛ ክፍል', labelEn: 'Grade 6' },
  { level: 7, labelAm: '7ኛ ክፍል', labelEn: 'Grade 7' },
  { level: 8, labelAm: '8ኛ ክፍል', labelEn: 'Grade 8' },
  { level: 9, labelAm: '9ኛ ክፍል', labelEn: 'Grade 9' },
  { level: 10, labelAm: '10ኛ ክፍል', labelEn: 'Grade 10' },
  { level: 11, labelAm: '11ኛ ክፍል', labelEn: 'Grade 11' },
  { level: 12, labelAm: '12ኛ ክፍል', labelEn: 'Grade 12' },
];

export const STREAMS: { key: AcademicStream; labelAm: string; labelEn: string; icon: string }[] = [
  { key: 'natural', labelAm: '🌿 የተፈጥሮ ሳይንስ', labelEn: 'Natural Science', icon: '🌿' },
  { key: 'social', labelAm: '🏛️ የማኅበራዊ ሳይንስ', labelEn: 'Social Science', icon: '🏛️' },
];

export const EXAM_GRADES: GradeLevel[] = [6, 8, 12];

export const SUBJECTS_GRADE_6: SubjectDef[] = [
  { key: 'math', nameAm: 'ሒሳብ', nameEn: 'Mathematics', nameOm: 'Herrega', icon: '📐', color: 'from-blue-600 to-indigo-700' },
  { key: 'environmental_science', nameAm: 'አካባቢ ሳይንስ', nameEn: 'Environmental Science', nameOm: 'Saayinsii Naannoo', icon: '🌱', color: 'from-emerald-600 to-teal-700' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English', nameOm: 'Ingiliffaa', icon: '📖', color: 'from-amber-600 to-yellow-700' },
  { key: 'amharic', nameAm: 'አማርኛ', nameEn: 'Amharic', nameOm: 'Amaariffaa', icon: '🇪🇹', color: 'from-rose-600 to-red-700' },
  { key: 'afaan_oromoo', nameAm: 'Afaan Oromoo', nameEn: 'Afaan Oromoo', nameOm: 'Afaan Oromoo', icon: '🌳', color: 'from-green-600 to-emerald-700' },
  { key: 'moral_education', nameAm: 'ግብረ ገብ', nameEn: 'Moral Education', nameOm: 'Barnoota Safuu', icon: '🤝', color: 'from-purple-600 to-violet-700' },
];

export const SUBJECTS_GRADE_7_8: SubjectDef[] = [
  { key: 'math', nameAm: 'ሒሳብ', nameEn: 'Mathematics', icon: '📐', color: 'from-blue-600 to-indigo-700' },
  { key: 'general_science', nameAm: 'አጠቃላይ ሳይንስ', nameEn: 'General Science', icon: '🔬', color: 'from-emerald-600 to-teal-700' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English', icon: '📖', color: 'from-amber-600 to-yellow-700' },
  { key: 'social_studies', nameAm: 'ኅብረተሰብ ጥናት', nameEn: 'Social Studies', icon: '🌍', color: 'from-orange-600 to-red-700' },
  { key: 'citizenship', nameAm: 'ዜግነት', nameEn: 'Citizenship', icon: '⚖️', color: 'from-purple-600 to-violet-700' },
  { key: 'it', nameAm: 'መረጃ ቴክኖሎጂ', nameEn: 'Information Technology', icon: '💻', color: 'from-cyan-600 to-blue-700' },
  { key: 'mother_tongue', nameAm: 'የአፍ መፍቻ ቋንቋ', nameEn: 'Mother Tongue', icon: '📜', color: 'from-rose-600 to-pink-700' },
  { key: 'cte', nameAm: 'CTE (የሙያና ቴክኒክ)', nameEn: 'Career & Technical Education', icon: '🛠️', color: 'from-slate-600 to-stone-700' },
];

export const SUBJECTS_GRADE_9_10: SubjectDef[] = [
  { key: 'math', nameAm: 'ሒሳብ', nameEn: 'Mathematics', icon: '📐', color: 'from-blue-600 to-indigo-700' },
  { key: 'physics', nameAm: 'ፊዚክስ', nameEn: 'Physics', icon: '⚛️', color: 'from-sky-600 to-blue-700' },
  { key: 'chemistry', nameAm: 'ኬሚስትሪ', nameEn: 'Chemistry', icon: '🧪', color: 'from-teal-600 to-emerald-700' },
  { key: 'biology', nameAm: 'ባዮሎጂ', nameEn: 'Biology', icon: '🧬', color: 'from-green-600 to-emerald-700' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English', icon: '📖', color: 'from-amber-600 to-yellow-700' },
  { key: 'history', nameAm: 'ታሪክ', nameEn: 'History', icon: '🏺', color: 'from-orange-700 to-amber-800' },
  { key: 'geography', nameAm: 'ጂኦግራፊ', nameEn: 'Geography', icon: '🗺️', color: 'from-lime-600 to-emerald-700' },
  { key: 'economics', nameAm: 'ኢኮኖሚክስ', nameEn: 'Economics', icon: '📈', color: 'from-emerald-700 to-teal-800' },
  { key: 'citizenship', nameAm: 'ዜግነት', nameEn: 'Citizenship', icon: '⚖️', color: 'from-purple-600 to-violet-700' },
  { key: 'it', nameAm: 'IT', nameEn: 'Information Technology', icon: '💻', color: 'from-cyan-600 to-blue-700' },
];

export const SUBJECTS_GRADE_11_12_NATURAL: SubjectDef[] = [
  { key: 'math_natural', nameAm: 'ሒሳብ', nameEn: 'Mathematics (Natural)', icon: '📐', color: 'from-blue-600 to-indigo-700' },
  { key: 'physics', nameAm: 'ፊዚክስ', nameEn: 'Physics', icon: '⚛️', color: 'from-sky-600 to-blue-700' },
  { key: 'chemistry', nameAm: 'ኬሚስትሪ', nameEn: 'Chemistry', icon: '🧪', color: 'from-teal-600 to-emerald-700' },
  { key: 'biology', nameAm: 'ባዮሎጂ', nameEn: 'Biology', icon: '🧬', color: 'from-green-600 to-emerald-700' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English', icon: '📖', color: 'from-amber-600 to-yellow-700' },
  { key: 'it', nameAm: 'IT', nameEn: 'Information Technology', icon: '💻', color: 'from-cyan-600 to-blue-700' },
  { key: 'citizenship', nameAm: 'ዜግነት', nameEn: 'Citizenship', icon: '⚖️', color: 'from-purple-600 to-violet-700' },
];

export const SUBJECTS_GRADE_11_12_SOCIAL: SubjectDef[] = [
  { key: 'math_social', nameAm: 'ሒሳብ', nameEn: 'Mathematics (Social)', icon: '📐', color: 'from-blue-600 to-indigo-700' },
  { key: 'history', nameAm: 'ታሪክ', nameEn: 'History', icon: '🏺', color: 'from-orange-700 to-amber-800' },
  { key: 'geography', nameAm: 'ጂኦግራፊ', nameEn: 'Geography', icon: '🗺️', color: 'from-lime-600 to-emerald-700' },
  { key: 'economics', nameAm: 'ኢኮኖሚክስ', nameEn: 'Economics', icon: '📈', color: 'from-emerald-700 to-teal-800' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English', icon: '📖', color: 'from-amber-600 to-yellow-700' },
  { key: 'business', nameAm: 'ቢዝነስ', nameEn: 'Business Education', icon: '💼', color: 'from-violet-700 to-purple-800' },
  { key: 'it', nameAm: 'IT', nameEn: 'Information Technology', icon: '💻', color: 'from-cyan-600 to-blue-700' },
  { key: 'citizenship', nameAm: 'ዜግነት', nameEn: 'Citizenship', icon: '⚖️', color: 'from-purple-600 to-violet-700' },
];

// Helper to get subjects based on grade and stream
export function getSubjectsForGradeAndStream(grade: GradeLevel, stream?: AcademicStream): SubjectDef[] {
  if (grade === 6) {
    return SUBJECTS_GRADE_6;
  }
  if (grade === 7 || grade === 8) {
    return SUBJECTS_GRADE_7_8;
  }
  if (grade === 9 || grade === 10) {
    return SUBJECTS_GRADE_9_10;
  }
  // Grade 11 or 12
  if (stream === 'social') {
    return SUBJECTS_GRADE_11_12_SOCIAL;
  }
  return SUBJECTS_GRADE_11_12_NATURAL;
}

// Exam Hub Subjects
export const EXAM_SUBJECTS_GRADE_6: { key: string; nameAm: string; nameEn: string; nameOm: string }[] = [
  { key: 'all', nameAm: 'ሁሉም', nameEn: 'All Papers', nameOm: 'Hunda' },
  { key: 'math', nameAm: 'ሒሳብ', nameEn: 'Mathematics', nameOm: 'Herrega' },
  { key: 'environmental_science', nameAm: 'አካባቢ ሳይንስ', nameEn: 'Environmental Science', nameOm: 'Saayinsii Naannoo' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English', nameOm: 'Ingiliffaa' },
  { key: 'amharic', nameAm: 'አማርኛ', nameEn: 'Amharic', nameOm: 'Amaariffaa' },
  { key: 'afaan_oromoo', nameAm: 'Afaan Oromoo', nameEn: 'Afaan Oromoo', nameOm: 'Afaan Oromoo' },
  { key: 'moral_education', nameAm: 'ግብረ ገብ', nameEn: 'Moral Education', nameOm: 'Barnoota Safuu' },
];

export const EXAM_SUBJECTS_GRADE_8: { key: string; nameAm: string; nameEn: string }[] = [
  { key: 'all', nameAm: 'ሁሉም', nameEn: 'All Papers' },
  { key: 'math', nameAm: 'ሒሳብ', nameEn: 'Mathematics' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English' },
  { key: 'general_science', nameAm: 'አጠቃላይ ሳይንስ', nameEn: 'General Science' },
  { key: 'social_studies', nameAm: 'ኅብረተሰብ ጥናት', nameEn: 'Social Studies' },
  { key: 'citizenship', nameAm: 'ዜግነት', nameEn: 'Citizenship' },
  { key: 'mother_tongue', nameAm: 'የሀገር በቀል/የአፍ መፍቻ ቋንቋ', nameEn: 'Mother Tongue' },
];

export const EXAM_SUBJECTS_GRADE_12_NATURAL: { key: string; nameAm: string; nameEn: string }[] = [
  { key: 'all', nameAm: 'ሁሉም', nameEn: 'All Papers' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English' },
  { key: 'math_natural', nameAm: 'ሒሳብ (Natural)', nameEn: 'Math (Natural)' },
  { key: 'sat', nameAm: 'ስኮላስቲክ አፕቲትዩድ (SAT)', nameEn: 'Scholastic Aptitude (SAT)' },
  { key: 'physics', nameAm: 'ፊዚክስ', nameEn: 'Physics' },
  { key: 'chemistry', nameAm: 'ኬሚስትሪ', nameEn: 'Chemistry' },
  { key: 'biology', nameAm: 'ባዮሎጂ', nameEn: 'Biology' },
];

export const EXAM_SUBJECTS_GRADE_12_SOCIAL: { key: string; nameAm: string; nameEn: string }[] = [
  { key: 'all', nameAm: 'ሁሉም', nameEn: 'All Papers' },
  { key: 'english', nameAm: 'እንግሊዝኛ', nameEn: 'English' },
  { key: 'math_social', nameAm: 'ሒሳብ (Social)', nameEn: 'Math (Social)' },
  { key: 'sat', nameAm: 'ስኮላስቲክ አፕቲትዩድ (SAT)', nameEn: 'Scholastic Aptitude (SAT)' },
  { key: 'history', nameAm: 'ታሪክ', nameEn: 'History' },
  { key: 'geography', nameAm: 'ጂኦግራፊ', nameEn: 'Geography' },
  { key: 'economics', nameAm: 'ኢኮኖሚክስ', nameEn: 'Economics' },
];
