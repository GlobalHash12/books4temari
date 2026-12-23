import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  BookOpen,
  Search,
  ArrowRight,
  BookmarkCheck,
  Clock,
  Trash2,
} from 'lucide-react';
import {
  getBookChapterCount,
  getBookQuizCount,
  getBookSubtitle,
  getBookTitle,
} from '../utils/bookHelpers';
import { BookCoverThumb } from './BookCoverThumb';
import { countActiveUnlocksForBook } from '../services/adUnlock';
import { safeGetItem, safeSetItem } from '../services/safeLocalStorage';

const LIBRARY_GRADE_KEY = 'ewket_library_grade';

export const LibraryView: React.FC = () => {
  const {
    books,
    profile,
    toggleSavedBook,
    openReader,
    setCurrentTab,
    language,
  } = useApp();

  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  const [tab, setTab] = useState<'saved' | 'recent'>('saved');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGrade, setFilterGradeState] = useState<number | 'all'>(() => {
    const saved = safeGetItem(LIBRARY_GRADE_KEY);
    if (!saved || saved === 'all') return 'all';
    const num = Number(saved);
    return [6, 7, 8, 9, 10, 11, 12].includes(num) ? num : 'all';
  });

  const setFilterGrade = (grade: number | 'all') => {
    setFilterGradeState(grade);
    safeSetItem(LIBRARY_GRADE_KEY, String(grade));
  };

  const sourceIds = tab === 'saved' ? profile.savedBookIds : profile.recentBookIds;
  const bookMap = new Map(books.map((b) => [b.id, b]));
  const listBooks = sourceIds
    .map((id) => bookMap.get(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const filteredBooks = listBooks.filter((book) => {
    if (filterGrade !== 'all' && book.grade !== filterGrade) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match = (
        book.titleAm +
        ' ' +
        book.titleEn +
        ' ' +
        (book.titleOm || '') +
        ' ' +
        book.subjectAm +
        ' ' +
        book.subjectEn
      ).toLowerCase();
      if (!match.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Saved vs Recent Switcher */}
      <div className="bg-slate-900 p-1.5 rounded-2xl border border-slate-800 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('saved')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            tab === 'saved'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>
            {isAmharic
              ? `የተቀመጡ (${profile.savedBookIds.length})`
              : isOromoo
              ? `Kan Qusataman (${profile.savedBookIds.length})`
              : `Saved Guides (${profile.savedBookIds.length})`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('recent')}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            tab === 'recent'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>
            {isAmharic
              ? `በቅርብ የተነበቡ (${profile.recentBookIds.length})`
              : isOromoo
              ? `Dhiyootti Dubbifaman (${profile.recentBookIds.length})`
              : `Recently Read (${profile.recentBookIds.length})`}
          </span>
        </button>
      </div>

      {/* Search & Grade Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isAmharic
                ? 'በቤተ-መጽሐፍትዎ ውስጥ ይፈልጉ...'
                : isOromoo
                ? 'Mana kitaabaa keessatti barbaadi...'
                : 'Search your library...'
            }
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
          />
        </div>

        <select
          value={filterGrade}
          onChange={(e) =>
            setFilterGrade(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="bg-slate-900 border border-slate-800 text-slate-300 rounded-xl px-3 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
        >
          <option value="all">
            {isAmharic ? 'ሁሉም ክፍሎች' : isOromoo ? 'Kutaalee Hunda' : 'All Grades'}
          </option>
          {[6, 7, 8, 9, 10, 11, 12].map((g) => (
            <option key={g} value={g}>
              {isAmharic ? `${g}ኛ ክፍል` : isOromoo ? `Kutaa ${g}` : `Grade ${g}`}
            </option>
          ))}
        </select>
      </div>

      {/* Book List */}
      {filteredBooks.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-3">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-200">
            {tab === 'saved'
              ? isAmharic
                ? 'እስካሁን የተቀመጠ መጽሐፍ የለም'
                : isOromoo
                ? 'Kitaabni qusatame amma hin jiru'
                : 'No saved guides yet'
              : isAmharic
              ? 'በቅርብ የተነበበ መጽሐፍ የለም'
              : isOromoo
              ? 'Kitaabni dhiyootti dubbifame hin jiru'
              : 'No recently read guides'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {isAmharic
              ? 'ከመደብር የሚፈልጉትን መጽሐፍ ያስቀምጡ ወይም በነፃ ማንበብ ይጀምሩ።'
              : isOromoo
              ? 'Kuusaa irraa kitaaba barbaaddu qusadhu yookiin dubbisuu jalqabi.'
              : 'Save any textbook or exam guide from the Store for quick offline-cached access.'}
          </p>
          <button
            type="button"
            onClick={() => setCurrentTab('store')}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
          >
            <span>
              {isAmharic ? 'ወደ መደብር ሂድ' : isOromoo ? 'Gara Kuusaatti Deemi' : 'Browse Store'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBooks.map((book) => {
            const quizCount = getBookQuizCount(book);
            const activeUnlocks = countActiveUnlocksForBook(book.id);
            const saved = profile.savedBookIds.includes(book.id);

            return (
              <div
                key={book.id}
                className="bg-slate-900 rounded-2xl border border-slate-800/90 p-4 shadow-lg transition flex flex-col justify-between gap-4 hover:border-emerald-500/40 group"
              >
                <div className="flex gap-3.5">
                  <BookCoverThumb book={book} language={language} />

                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 flex-wrap">
                      <span className="font-bold text-emerald-400">
                        {isAmharic ? `${book.grade}ኛ ክፍል` : isOromoo ? `Kutaa ${book.grade}` : `Grade ${book.grade}`}
                      </span>
                      {book.stream && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-300">
                            {book.stream === 'natural'
                              ? isAmharic
                                ? 'ተፈጥሮ ሳይንስ'
                                : 'Natural'
                              : isAmharic
                              ? 'ማኅበራዊ'
                              : 'Social'}
                          </span>
                        </>
                      )}
                      {activeUnlocks > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-400 font-semibold">
                            {activeUnlocks}{' '}
                            {isAmharic ? 'ክፍት (1 ሰዓት)' : 'active unlock'}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="font-bold text-sm text-slate-100 group-hover:text-emerald-300 transition line-clamp-2">
                      {getBookTitle(book, language)}
                    </h3>
                    {getBookSubtitle(book, language) && (
                      <p className="text-[11px] text-slate-400 line-clamp-2 font-normal">
                        {getBookSubtitle(book, language)}
                      </p>
                    )}
                    <div className="text-[10px] text-slate-500">
                      {getBookChapterCount(book)}{' '}
                      {isAmharic ? 'ምዕራፎች' : isOromoo ? 'boqonnaa' : 'chapters'}
                      {quizCount > 0 ? ` · ${quizCount} ${isAmharic ? 'ጥያቄዎች' : 'Qs'}` : ''}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  {saved ? (
                    <button
                      type="button"
                      onClick={() => toggleSavedBook(book.id)}
                      className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAmharic ? 'አስወግድ' : isOromoo ? 'Haqi' : 'Remove'}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      {book.materialType === 'textbook'
                        ? isAmharic
                          ? 'የተማሪው መማሪያ'
                          : 'Textbook'
                        : isAmharic
                        ? 'የፈተና ሞዴል'
                        : 'Exam Prep'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => openReader(book)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {isAmharic ? 'ያንብቡ' : isOromoo ? 'Dubbisi' : 'Read Now'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
