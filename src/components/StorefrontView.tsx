import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { GradeLevel, AcademicStream, MaterialType, ExamHub } from '../types';
import {
  GRADES,
  STREAMS,
  getSubjectsForGradeAndStream,
  EXAM_SUBJECTS_GRADE_6,
  EXAM_SUBJECTS_GRADE_8,
  EXAM_SUBJECTS_GRADE_12_NATURAL,
  EXAM_SUBJECTS_GRADE_12_SOCIAL,
} from '../data/curriculum';
import {
  BookOpen,
  Award,
  Search,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Loader2,
  Target,
} from 'lucide-react';
import {
  getBookChapterCount,
  getBookQuizCount,
  getBookSubtitle,
  getBookTitle,
} from '../utils/bookHelpers';
import { BookCoverThumb } from './BookCoverThumb';
import { safeGetItem, safeSetItem } from '../services/safeLocalStorage';

const STORE_GRADE_KEY = 'ewket_store_grade';
const STORE_STREAM_KEY = 'ewket_store_stream';

export const StorefrontView: React.FC = () => {
  const {
    books,
    isLoadingCatalog,
    catalogSource,
    reloadCatalog,
    openReader,
    language,
    isBookSaved,
    toggleSavedBook,
  } = useApp();

  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  const [activeSection, setActiveSection] = useState<MaterialType>('textbook');

  const [selectedGrade, setSelectedGradeState] = useState<GradeLevel>(() => {
    const saved = Number(safeGetItem(STORE_GRADE_KEY));
    return ([6, 7, 8, 9, 10, 11, 12].includes(saved) ? saved : 12) as GradeLevel;
  });
  const [selectedStream, setSelectedStreamState] = useState<AcademicStream>(() => {
    return safeGetItem(STORE_STREAM_KEY) === 'social' ? 'social' : 'natural';
  });
  const [selectedSubjectKey, setSelectedSubjectKey] = useState<string>('all');

  const setSelectedGrade = (g: GradeLevel) => {
    setSelectedGradeState(g);
    safeSetItem(STORE_GRADE_KEY, String(g));
  };

  const setSelectedStream = (s: AcademicStream) => {
    setSelectedStreamState(s);
    safeSetItem(STORE_STREAM_KEY, s);
  };

  const [selectedExamHub, setSelectedExamHub] = useState<ExamHub>('grade_12_entrance');
  const [examGrade12Stream, setExamGrade12Stream] = useState<AcademicStream>(() => {
    return safeGetItem(STORE_STREAM_KEY) === 'social' ? 'social' : 'natural';
  });
  const [selectedExamSubjectKey, setSelectedExamSubjectKey] = useState<string>('all');

  const [searchQuery, setSearchQuery] = useState('');

  const availableTextbookSubjects = getSubjectsForGradeAndStream(
    selectedGrade,
    selectedGrade === 11 || selectedGrade === 12 ? selectedStream : undefined
  );

  const filteredBooks = books.filter((book) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (
        book.titleAm +
        ' ' +
        book.titleEn +
        ' ' +
        (book.titleOm || '') +
        ' ' +
        book.subtitleAm +
        ' ' +
        book.subtitleEn +
        ' ' +
        (book.subtitleOm || '')
      ).toLowerCase();
      if (!matchTitle.includes(q)) return false;
    }

    if (activeSection === 'textbook') {
      if (book.materialType !== 'textbook') return false;
      if (book.grade !== selectedGrade) return false;
      if ((selectedGrade === 11 || selectedGrade === 12) && book.stream && book.stream !== selectedStream) {
        return false;
      }
      if (selectedSubjectKey !== 'all' && book.subjectKey !== selectedSubjectKey) {
        return false;
      }
      return true;
    }

    if (book.materialType !== 'exam_prep') return false;
    if (selectedExamHub === 'grade_6_regional') {
      if (book.examHub !== 'grade_6_regional' && book.grade !== 6) return false;
      if (selectedExamSubjectKey !== 'all' && book.subjectKey !== selectedExamSubjectKey) return false;
    } else if (selectedExamHub === 'grade_8_ministry') {
      if (book.examHub !== 'grade_8_ministry' && book.grade !== 8) return false;
      if (selectedExamSubjectKey !== 'all' && book.subjectKey !== selectedExamSubjectKey) return false;
    } else {
      if (book.examHub !== 'grade_12_entrance' && book.grade !== 12) return false;
      if (book.stream && book.stream !== examGrade12Stream) return false;
      if (selectedExamSubjectKey !== 'all' && book.subjectKey !== selectedExamSubjectKey) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Free Ad-Supported Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-5 shadow-xl border border-emerald-500/30">
        <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-amber-400/15 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isAmharic
                  ? '100% ነፃ • በማስታወቂያ የሚደገፍ'
                  : isOromoo
                  ? '100% Bilisa • Beeksisaan Deeggarama'
                  : '100% Free • Ad-Supported'}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug">
              {isAmharic
                ? 'ሁሉም የ6ኛ - 12ኛ ክፍል መማሪያዎች እና ፈተናዎች በነፃ!'
                : isOromoo
                ? 'Kitaabota fi Qormaata Kutaa 6 - 12 Hunda Bilisaan!'
                : 'Free Grade 6–12 Textbooks & National Exam Guides'}
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
              {isAmharic
                ? 'ምዕራፍ 1 ሁልጊዜ ነፃ ነው። ተጨማሪ ምዕራፎችን (እና 60 ጥያቄዎችን) አንድ አጭር ማስታወቂያ በማየት ለ1 ሰዓት ይክፈቱ።'
                : isOromoo
                ? 'Boqonnaan 1 yeroo hunda bilisa. Boqonnaalee itti aanan beeksisa gabaabaa 1 ilaaluun sa’aatii 1f bani.'
                : 'Chapter 1 is always free. Watch one quick ad to unlock even & next chapters (or exam Tiers 2 & 3) for 1 hour.'}
            </p>
          </div>
          {catalogSource === 'cache' && (
            <button
              type="button"
              onClick={() => void reloadCatalog()}
              className="self-start sm:self-center shrink-0 bg-emerald-950/60 hover:bg-emerald-950 text-emerald-200 border border-emerald-400/30 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAmharic ? 'አድስ' : isOromoo ? 'Haaromsi' : 'Refresh'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Prominent 2-Section Switcher */}
      <div className="bg-slate-900 p-1.5 rounded-2xl border border-slate-800 shadow-inner grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setActiveSection('textbook');
            setSelectedSubjectKey('all');
          }}
          className={`py-3 px-3 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer ${
            activeSection === 'textbook'
              ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>
            {isAmharic
              ? 'የክፍል መማሪያ'
              : isOromoo
              ? 'Kitaaba Barnootaa'
              : 'Student Textbooks'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSection('exam_prep');
            setSelectedExamSubjectKey('all');
          }}
          className={`py-3 px-3 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer ${
            activeSection === 'exam_prep'
              ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>
            {isAmharic
              ? 'ለፈተና ማዘጋጃ'
              : isOromoo
              ? 'Qormaata Qophaa’inaa'
              : 'Exam Prep'}
          </span>
        </button>
      </div>

      {/* Sub-Section Filters */}
      {activeSection === 'textbook' ? (
        <div className="space-y-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {isAmharic
                ? 'ክፍል ይምረጡ (Grades 6 - 12)'
                : isOromoo
                ? 'Kutaa Filadhu (6 - 12)'
                : 'Select Grade Level (6 - 12)'}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {GRADES.map((g) => (
                <button
                  key={g.level}
                  type="button"
                  onClick={() => {
                    setSelectedGrade(g.level);
                    setSelectedSubjectKey('all');
                  }}
                  className={`py-2 px-2 rounded-xl text-xs sm:text-sm font-bold transition text-center cursor-pointer border ${
                    selectedGrade === g.level
                      ? 'bg-emerald-600 border-emerald-400 text-white shadow-md shadow-emerald-950'
                      : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:bg-slate-700/60 hover:text-white'
                  }`}
                >
                  {isAmharic ? g.labelAm : isOromoo ? `Kutaa ${g.level}` : g.labelEn}
                </button>
              ))}
            </div>
          </div>

          {(selectedGrade === 11 || selectedGrade === 12) && (
            <div className="pt-2 border-t border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                {isAmharic
                  ? 'የጥናት ዘርፍ'
                  : isOromoo
                  ? 'Damee Barnootaa'
                  : 'Academic Stream'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STREAMS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setSelectedStream(s.key);
                      setSelectedSubjectKey('all');
                    }}
                    className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer border ${
                      selectedStream === s.key
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <span>
                      {isAmharic
                        ? s.labelAm
                        : isOromoo
                        ? s.key === 'natural'
                          ? 'Saayinsii Uumamaa'
                          : 'Saayinsii Hawaasaa'
                        : s.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {isAmharic ? 'የትምህርት አይነት' : isOromoo ? 'Gosa Barnootaa' : 'Subject'}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedSubjectKey('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition border ${
                  selectedSubjectKey === 'all'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {isAmharic ? 'ሁሉም' : isOromoo ? 'Hunda' : 'All Subjects'}
              </button>
              {availableTextbookSubjects.map((subj) => (
                <button
                  key={subj.key}
                  type="button"
                  onClick={() => setSelectedSubjectKey(subj.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition flex items-center gap-1.5 border ${
                    selectedSubjectKey === subj.key
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{subj.icon}</span>
                  <span>
                    {isAmharic
                      ? subj.nameAm
                      : isOromoo && subj.nameOm
                      ? subj.nameOm
                      : subj.nameEn}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            {isAmharic
              ? 'የፈተና ማዕከል ይምረጡ'
              : isOromoo
              ? 'Wiirtuu Qormaataa Filadhu'
              : 'Select Examination Hub'}
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSelectedExamHub('grade_6_regional');
                setSelectedExamSubjectKey('all');
              }}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                selectedExamHub === 'grade_6_regional'
                  ? 'bg-amber-500/15 border-amber-500 text-white shadow-md'
                  : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 flex items-center justify-center text-sky-400 shrink-0 font-bold">
                6
              </div>
              <div>
                <div className="font-bold text-xs sm:text-sm text-slate-100">
                  {isAmharic
                    ? 'የ6ኛ ክፍል ክልላዊ ፈተና'
                    : isOromoo
                    ? 'Qormaata Naannoo Kutaa 6ffaa'
                    : 'Grade 6 Regional Exam'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isAmharic
                    ? 'የመጀመሪያ ደረጃ ማጠቃለያ ሞዴል ፈተናዎች እና መልሶች'
                    : isOromoo
                    ? 'Qormaata Xumuraa Sadarkaa 1ffaa fi Deebii Isaa'
                    : 'Primary school leaving model exams & explanations'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedExamHub('grade_8_ministry');
                setSelectedExamSubjectKey('all');
              }}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                selectedExamHub === 'grade_8_ministry'
                  ? 'bg-amber-500/15 border-amber-500 text-white shadow-md'
                  : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 font-bold">
                8
              </div>
              <div>
                <div className="font-bold text-xs sm:text-sm text-slate-100">
                  {isAmharic
                    ? 'የ8ኛ ክፍል ሚኒስትሪ ፈተና'
                    : isOromoo
                    ? 'Qormaata Ministeeraa Kutaa 8ffaa'
                    : 'Grade 8 Regional Ministry'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isAmharic
                    ? 'የክልል ሚኒስትሪ ሞዴል ፈተናዎች እና አፈታት'
                    : isOromoo
                    ? 'Qormaata moodeelaa fi furmaata isaa'
                    : 'Regional standard models & step-by-step solutions'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedExamHub('grade_12_entrance');
                setSelectedExamSubjectKey('all');
              }}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                selectedExamHub === 'grade_12_entrance'
                  ? 'bg-amber-500/15 border-amber-500 text-white shadow-md'
                  : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 font-bold">
                12
              </div>
              <div>
                <div className="font-bold text-xs sm:text-sm text-slate-100">
                  {isAmharic
                    ? 'የ12ኛ ክፍል ዩኒቨርሲቲ መግቢያ'
                    : isOromoo
                    ? 'Qormaata Seensa Yunivarsiitii Kutaa 12ffaa'
                    : 'Grade 12 University Entrance'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isAmharic
                    ? 'ብሔራዊ የዩኒቨርሲቲ መግቢያ ፈተናዎች (60 ጥያቄዎች)'
                    : isOromoo
                    ? 'Qormaata biyyoolessaa fi ibsa deebii (Gaaffilee 60)'
                    : 'National entrance exam papers & 60-question Tier 1/2/3 banks'}
                </div>
              </div>
            </button>
          </div>

          {selectedExamHub === 'grade_12_entrance' && (
            <div className="pt-2 border-t border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                {isAmharic
                  ? 'የ12ኛ ክፍል ዘርፍ'
                  : isOromoo
                  ? 'Damee Kutaa 12ffaa'
                  : 'Grade 12 Stream'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STREAMS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setExamGrade12Stream(s.key);
                      setSelectedExamSubjectKey('all');
                    }}
                    className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer border ${
                      examGrade12Stream === s.key
                        ? 'bg-emerald-600 border-emerald-400 text-white shadow-md'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <span>
                      {isAmharic
                        ? s.labelAm
                        : isOromoo
                        ? s.key === 'natural'
                          ? 'Saayinsii Uumamaa'
                          : 'Saayinsii Hawaasaa'
                        : s.labelEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {isAmharic ? 'የፈተና ወረቀቶች' : isOromoo ? 'Waraqaa Qormaataa' : 'Exam Subjects'}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {selectedExamHub === 'grade_6_regional'
                ? EXAM_SUBJECTS_GRADE_6.map((sub) => (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => setSelectedExamSubjectKey(sub.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition border ${
                        selectedExamSubjectKey === sub.key
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isAmharic ? sub.nameAm : isOromoo ? sub.nameOm : sub.nameEn}
                    </button>
                  ))
                : selectedExamHub === 'grade_8_ministry'
                ? EXAM_SUBJECTS_GRADE_8.map((sub) => (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => setSelectedExamSubjectKey(sub.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition border ${
                        selectedExamSubjectKey === sub.key
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isAmharic ? sub.nameAm : sub.nameEn}
                    </button>
                  ))
                : (examGrade12Stream === 'natural'
                    ? EXAM_SUBJECTS_GRADE_12_NATURAL
                    : EXAM_SUBJECTS_GRADE_12_SOCIAL
                  ).map((sub) => (
                    <button
                      key={sub.key}
                      type="button"
                      onClick={() => setSelectedExamSubjectKey(sub.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition border ${
                        selectedExamSubjectKey === sub.key
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {isAmharic ? sub.nameAm : sub.nameEn}
                    </button>
                  ))}
            </div>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            isAmharic
              ? 'የመማሪያ መጽሐፍ ወይም ፈተና ይፈልጉ...'
              : isOromoo
              ? 'Kitaaba yookiin qormaata barbaadi...'
              : 'Search textbooks or exam guides...'
          }
          className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-9 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      {/* Catalog Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-300">
            {isAmharic
              ? `የተገኙ መጻሕፍት (${filteredBooks.length})`
              : isOromoo
              ? `Kitaabota Argaman (${filteredBooks.length})`
              : `Available Guides (${filteredBooks.length})`}
          </span>
          <span className="text-[11px] text-emerald-400 font-semibold">
            {isAmharic ? 'ሁሉም ነፃ ንባብ' : isOromoo ? 'Dubbisa Bilisaa' : 'Free Access'}
          </span>
        </div>

        {isLoadingCatalog && books.length === 0 ? (
          <div className="text-center py-14 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-2.5">
            <Loader2 className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
            <p className="text-xs text-slate-400 font-medium">
              {isAmharic ? 'መጻሕፍት እየተጫኑ ነው...' : isOromoo ? 'Kitaabonni fe’amaa jiru...' : 'Loading catalog...'}
            </p>
          </div>
        ) : books.length === 0 ? (
          <div className="text-center py-14 px-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
            <FolderOpen className="w-12 h-12 text-amber-400/70 mx-auto" />
            <h3 className="text-base font-bold text-slate-100">
              {isAmharic
                ? 'የመጻሕፍት ካታሎግ ገና አልተጫነም'
                : isOromoo
                ? 'Kuusaan kitaabotaa amma hin fe’amne'
                : 'No static catalog found yet'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              {isAmharic
                ? 'ከአሮጌው መተግበሪያ የወረደውን public/books/ ፎልደር ወደዚህ ፕሮጀክት ውስጥ ሲያስቀምጡ ሁሉም መጻሕፍትና 60 ጥያቄዎች ወዲያውኑ ይታያሉ።'
                : isOromoo
                ? 'Fooldarii public/books/ jedhamu as keessatti yoo kaafte kitaabonni fi gaaffileen 60 hundi battalumatti mul’atu.'
                : 'Copy your exported public/books/ folder (containing catalog.json, covers, language JSONs, and quizzes.json) into public/books/ and refresh to load the entire library.'}
            </p>
            <button
              type="button"
              onClick={() => void reloadCatalog()}
              className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAmharic ? 'እንደገና ሞክር' : isOromoo ? 'Irra Deebi’i' : 'Retry Loading'}</span>
            </button>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-slate-900/50 border border-slate-800/80">
            <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-200">
              {isAmharic
                ? 'ለተመረጠው ክፍል መጽሐፍ አልተገኘም'
                : isOromoo
                ? 'Filannoo kanaaf kitaabni hin argamne'
                : 'No guides found for selected filter'}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              {isAmharic
                ? 'እባክዎ የተመረጠውን ክፍል ወይም የትምህርት አይነት ይቀይሩ።'
                : isOromoo
                ? 'Maaloo kutaa yookiin gosa barnootaa jijjiiri.'
                : 'Please adjust your grade, stream, or subject selection.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBooks.map((book) => {
              const quizCount = getBookQuizCount(book);
              const chaptersCount = getBookChapterCount(book);
              const saved = isBookSaved(book.id);

              return (
                <div
                  key={book.id}
                  className="bg-slate-900/90 hover:bg-slate-900 rounded-2xl border border-slate-800 hover:border-amber-500/40 p-4 shadow-lg transition flex flex-col justify-between gap-4 group"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openReader(book)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openReader(book);
                      }
                    }}
                    className="flex gap-3.5 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-xl"
                  >
                    <BookCoverThumb book={book} language={language} />

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 flex-wrap">
                        <span className="font-bold text-amber-400">
                          {isAmharic ? `${book.grade}ኛ ክፍል` : isOromoo ? `Kutaa ${book.grade}` : `Grade ${book.grade}`}
                        </span>
                        {book.stream && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-300">
                              {book.stream === 'natural'
                                ? isAmharic
                                  ? 'ተፈጥሮ ሳይንስ'
                                  : isOromoo
                                  ? 'Uumamaa'
                                  : 'Natural'
                                : isAmharic
                                ? 'ማኅበራዊ'
                                : isOromoo
                                ? 'Hawaasaa'
                                : 'Social'}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>
                          {chaptersCount}{' '}
                          {isAmharic ? 'ምዕራፎች' : isOromoo ? 'boqonnaa' : 'ch.'}
                        </span>
                        {quizCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-indigo-400 font-semibold inline-flex items-center gap-0.5">
                              <Target className="w-3 h-3" />
                              {quizCount} {isAmharic ? 'ጥያቄ' : 'Qs'}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-bold text-sm text-slate-100 group-hover:text-amber-300 transition line-clamp-2">
                        {getBookTitle(book, language)}
                      </h3>
                      {getBookSubtitle(book, language) && (
                        <p className="text-[11px] text-slate-400 line-clamp-2 font-normal">
                          {getBookSubtitle(book, language)}
                        </p>
                      )}
                      <div className="text-[11px] text-amber-300/90 font-semibold truncate pt-0.5">
                        {book.author}
                      </div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-1.5 truncate">
                        <span>{book.curriculumEdition}</span>
                        {book.availableLanguages.length > 0 && (
                          <>
                            <span>·</span>
                            <span className="uppercase font-mono text-slate-400">
                              {book.availableLanguages.join(' / ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Clean Free Card Footer */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSavedBook(book.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                        saved
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {saved ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          <span>{isAmharic ? 'ተቀምጧል' : isOromoo ? 'Qusatameera' : 'Saved'}</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>{isAmharic ? 'አስቀምጥ' : isOromoo ? 'Qusadhu' : 'Save'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openReader(book)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {isAmharic
                          ? 'በነፃ አንብብ'
                          : isOromoo
                          ? 'Bilisaan Dubbisi'
                          : 'Read Free'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
