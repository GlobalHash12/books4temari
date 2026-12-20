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
  Sparkles,
  BookOpen,
  Award,
  Search,
  Bookmark,
  BookmarkCheck,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  getBookChapterCount,
  getBookQuizCount,
  getBookSubtitle,
  getBookTitle,
} from '../utils/bookHelpers';
import { BookCoverThumb } from './BookCoverThumb';

export const StorefrontView: React.FC = () => {
  const {
    books,
    isLoadingCatalog,
    reloadCatalog,
    openReader,
    language,
    preferredGrade,
    setPreferredGrade,
    preferredStream,
    setPreferredStream,
    isBookmarked,
    toggleBookmark,
  } = useApp();

  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  const [activeSection, setActiveSection] = useState<MaterialType>('textbook');
  const [selectedSubjectKey, setSelectedSubjectKey] = useState<string>('all');
  const [selectedExamHub, setSelectedExamHub] = useState<ExamHub>('grade_12_entrance');
  const [examGrade12Stream, setExamGrade12Stream] = useState<AcademicStream>(preferredStream);
  const [selectedExamSubjectKey, setSelectedExamSubjectKey] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const availableTextbookSubjects = getSubjectsForGradeAndStream(
    preferredGrade,
    preferredGrade === 11 || preferredGrade === 12 ? preferredStream : undefined
  );

  const filteredBooks = books.filter((book) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const haystack = [
        book.titles.am,
        book.titles.en,
        book.titles.om,
        book.subtitles.am,
        book.subtitles.en,
        book.subtitles.om,
        book.subjectAm,
        book.subjectEn,
        book.subjectOm || '',
        book.author,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (activeSection === 'textbook') {
      if (book.materialType !== 'textbook') return false;
      if (book.grade !== preferredGrade) return false;
      if (
        (preferredGrade === 11 || preferredGrade === 12) &&
        book.stream &&
        book.stream !== preferredStream
      ) {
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
    } else if (selectedExamHub === 'grade_8_ministry') {
      if (book.examHub !== 'grade_8_ministry' && book.grade !== 8) return false;
    } else {
      if (book.examHub !== 'grade_12_entrance' && book.grade !== 12) return false;
      if (book.stream && book.stream !== examGrade12Stream) return false;
    }
    if (selectedExamSubjectKey !== 'all' && book.subjectKey !== selectedExamSubjectKey) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* 100% Free Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 p-5 shadow-xl border border-emerald-500/30">
        <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-amber-400/15 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/70 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>
              {isAmharic
                ? '100% ነፃ የትምህርት ፖርታል'
                : isOromoo
                ? '100% Bilisa — Barattoota Hundaaf'
                : '100% Free For All Ethiopian Students'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug">
            {isAmharic
              ? 'ሁሉም የ6ኛ - 12ኛ ክፍል መማሪያዎች እና ፈተናዎች በነፃ!'
              : isOromoo
              ? 'Kitaabota Kutaa 6 - 12 fi Qormaata Biyyaalessaa Bilisaan!'
              : 'All Grade 6–12 Master Guides & Exam Prep — Free Forever'}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/85 max-w-xl leading-relaxed">
            {isAmharic
              ? 'ምዕራፍ 1 ሁልጊዜ በነፃ ክፍት ነው። ቀጣይ ምዕራፎችን አጭር ማስታወቂያ በማየት ለ1 ሰዓት ይክፈቱ።'
              : isOromoo
              ? 'Boqonnaan 1 yeroo hunda bilisa. Boqonnaalee itti aanan beeksisa gabaabaa ilaaluun sa’aatii 1f bani.'
              : 'Chapter 1 is always free. Watch a short ad online to unlock pairs of upcoming chapters for 60 minutes — no payments or registration required.'}
          </p>
        </div>
      </div>

      {/* Top 2-Section Switcher: Textbooks vs Exam Prep */}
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
              ? 'የክፍል መማሪያ (Textbooks)'
              : isOromoo
              ? 'Kitaabota Barnootaa'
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
              ? 'ለፈተና ማዘጋጃ (Exam Prep)'
              : isOromoo
              ? 'Qophii Qormaataa'
              : 'Exam Prep / Model Q&A'}
          </span>
        </button>
      </div>

      {/* Filters */}
      {activeSection === 'textbook' ? (
        <div className="space-y-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800/80">
          <div>
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {isAmharic ? 'ክፍል ይምረጡ (Grades 6 - 12)' : 'Select Grade Level (6 - 12)'}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {GRADES.map((g) => (
                <button
                  key={g.level}
                  type="button"
                  onClick={() => {
                    setPreferredGrade(g.level as GradeLevel);
                    setSelectedSubjectKey('all');
                  }}
                  className={`py-2 px-2 rounded-xl text-xs sm:text-sm font-bold transition text-center cursor-pointer border ${
                    preferredGrade === g.level
                      ? 'bg-emerald-600 border-emerald-400 text-white shadow-md shadow-emerald-950'
                      : 'bg-slate-800/80 border-slate-700/60 text-slate-300 hover:bg-slate-700/60 hover:text-white'
                  }`}
                >
                  {isAmharic ? g.labelAm : g.labelEn}
                </button>
              ))}
            </div>
          </div>

          {(preferredGrade === 11 || preferredGrade === 12) && (
            <div className="pt-2 border-t border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                {isAmharic ? 'የጥናት ዘርፍ (Academic Stream)' : 'Academic Stream'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STREAMS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => {
                      setPreferredStream(s.key);
                      setSelectedSubjectKey('all');
                    }}
                    className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer border ${
                      preferredStream === s.key
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <span>{isAmharic ? s.labelAm : s.labelEn}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {isAmharic ? 'የትምህርት አይነት' : 'Subject Filter'}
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
                {isAmharic ? 'ሁሉም የትምህርት አይነቶች' : isOromoo ? 'Hunda' : 'All Subjects'}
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
            {(
              [
                {
                  key: 'grade_6_regional' as ExamHub,
                  num: '6',
                  color: 'bg-sky-500/20 text-sky-400',
                  title: isAmharic
                    ? 'የ6ኛ ክፍል ክልላዊ ፈተና'
                    : isOromoo
                    ? 'Qormaata Naannoo Kutaa 6ffaa'
                    : 'Grade 6 Regional Exam',
                  desc: isAmharic
                    ? 'የመጀመሪያ ደረጃ ማጠቃለያ ሞዴል ፈተናዎች'
                    : 'Primary School Leaving Model Exams & Past Papers',
                },
                {
                  key: 'grade_8_ministry' as ExamHub,
                  num: '8',
                  color: 'bg-amber-500/20 text-amber-400',
                  title: isAmharic
                    ? 'የ8ኛ ክፍል ሚኒስትሪ ፈተና'
                    : isOromoo
                    ? 'Qormaata Ministeeraa Kutaa 8ffaa'
                    : 'Grade 8 Regional Ministry',
                  desc: isAmharic
                    ? 'የክልል ሚኒስትሪ ሞዴል ፈተናዎች እና አፈታት'
                    : 'Regional standard models & step-by-step solutions',
                },
                {
                  key: 'grade_12_entrance' as ExamHub,
                  num: '12',
                  color: 'bg-emerald-500/20 text-emerald-400',
                  title: isAmharic
                    ? 'የ12ኛ ክፍል ዩኒቨርሲቲ መግቢያ'
                    : isOromoo
                    ? 'Qormaata Seensa Yuunivarsiitii Kutaa 12ffaa'
                    : 'Grade 12 University Entrance',
                  desc: isAmharic
                    ? 'ብሔራዊ የዩኒቨርሲቲ መግቢያ ፈተናዎች'
                    : 'National entrance exam papers & detailed explanations',
                },
              ]
            ).map((hub) => (
              <button
                key={hub.key}
                type="button"
                onClick={() => {
                  setSelectedExamHub(hub.key);
                  setSelectedExamSubjectKey('all');
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                  selectedExamHub === hub.key
                    ? 'bg-amber-500/15 border-amber-500 text-white shadow-md'
                    : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-bold ${hub.color}`}>
                  {hub.num}
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-slate-100">{hub.title}</div>
                  <div className="text-[11px] text-slate-400">{hub.desc}</div>
                </div>
              </button>
            ))}
          </div>

          {selectedExamHub === 'grade_12_entrance' && (
            <div className="pt-2 border-t border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                {isAmharic ? 'የ12ኛ ክፍል ዘርፍ' : 'Grade 12 Stream'}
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
                    <span>{isAmharic ? s.labelAm : s.labelEn}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-slate-800">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {isAmharic ? 'የፈተና ወረቀቶች' : 'Exam Subjects'}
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
              : 'Search master guides or exam papers...'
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
              : `Available Master Guides (${filteredBooks.length})`}
          </span>
          <span className="text-[11px] font-bold text-emerald-400">
            {isAmharic ? '100% ነፃ' : isOromoo ? '100% Bilisa' : '100% Free'}
          </span>
        </div>

        {isLoadingCatalog ? (
          <div className="text-center py-16 px-4 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-2">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400 mx-auto" />
            <p className="text-xs text-slate-400">
              {isAmharic ? 'ካታሎግ በመጫን ላይ ነው...' : 'Loading catalog...'}
            </p>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-3">
            <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-base font-bold text-slate-200">
              {isAmharic
                ? 'ለተመረጠው ክፍል መጽሐፍ አልተገኘም'
                : 'No guides found for this selection'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {isAmharic
                ? 'እባክዎ የተመረጠውን ክፍል ወይም የትምህርት አይነት ይቀይሩ።'
                : 'Try changing the grade, stream, or subject filter above.'}
            </p>
            <button
              type="button"
              onClick={() => void reloadCatalog()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAmharic ? 'እንደገና ጫን' : 'Refresh Catalog'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredBooks.map((book) => {
              const quizCount = getBookQuizCount(book);
              const chapterCount = getBookChapterCount(book);
              const saved = isBookmarked(book.id);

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

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black tracking-wide uppercase">
                          MASTER GUIDE
                        </span>
                        <span className="text-[11px] font-bold text-emerald-400">
                          {isAmharic ? `${book.grade}ኛ ክፍል` : `Grade ${book.grade}`}
                        </span>
                        {book.stream && (
                          <span className="text-[11px] text-slate-400">
                            · {book.stream === 'natural' ? (isAmharic ? 'ተፈጥሮ' : 'Natural') : (isAmharic ? 'ማኅበራዊ' : 'Social')}
                          </span>
                        )}
                      </div>

                      <h3 className="font-extrabold text-sm text-slate-100 group-hover:text-amber-300 transition line-clamp-2 leading-snug">
                        {getBookTitle(book, language)}
                      </h3>

                      {getBookSubtitle(book, language) && (
                        <p className="text-[11px] text-slate-400 line-clamp-2">
                          {getBookSubtitle(book, language)}
                        </p>
                      )}

                      <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap pt-0.5">
                        <span>
                          {chapterCount} {isAmharic ? 'ምዕራፎች' : 'chapters'}
                        </span>
                        {quizCount > 0 && (
                          <span className="text-indigo-400 font-semibold">
                            · {quizCount} {isAmharic ? 'ጥያቄዎች' : 'Qs'}
                          </span>
                        )}
                        {book.examYear && (
                          <span className="text-sky-400 font-semibold">· {book.examYear}</span>
                        )}
                      </div>

                      <div className="text-[10px] text-slate-500 truncate">
                        {book.author} · {book.edition}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleBookmark(book.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                        saved
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {saved ? (
                        <BookmarkCheck className="w-3.5 h-3.5" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {saved
                          ? isAmharic
                            ? 'ተቀምጧል'
                            : isOromoo
                            ? 'Olkaa’ameera'
                            : 'Saved'
                          : isAmharic
                          ? 'አስቀምጥ'
                          : isOromoo
                          ? 'Olkaa’i'
                          : 'Save'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openReader(book)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-md shadow-emerald-950/40 transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {isAmharic
                          ? 'በነፃ ያንብቡ'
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
