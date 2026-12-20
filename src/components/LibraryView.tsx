import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  BookOpen,
  Search,
  Bookmark,
  Trash2,
  ArrowRight,
  HardDrive,
} from 'lucide-react';
import {
  getBookChapterCount,
  getBookQuizCount,
  getBookSubtitle,
  getBookTitle,
} from '../utils/bookHelpers';
import { listCachedBookIds } from '../services/indexedDbCache';
import { BookCoverThumb } from './BookCoverThumb';

export const LibraryView: React.FC = () => {
  const {
    books,
    bookmarkedBookIds,
    toggleBookmark,
    openReader,
    setCurrentTab,
    language,
  } = useApp();

  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterGrade, setFilterGrade] = useState<number | 'all'>('all');
  const [cachedIds, setCachedIds] = useState<string[]>([]);

  useEffect(() => {
    void listCachedBookIds().then(setCachedIds);
  }, [books.length]);

  const shelfBooks = books.filter(
    (b) => bookmarkedBookIds.includes(b.id) || cachedIds.includes(b.id)
  );

  const filteredBooks = shelfBooks.filter((book) => {
    if (filterGrade !== 'all' && book.grade !== filterGrade) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match = [
        book.titles.am,
        book.titles.en,
        book.titles.om,
        book.subjectAm,
        book.subjectEn,
        book.subjectOm || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!match.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-emerald-500/30 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-black text-base sm:text-lg text-white flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-emerald-400" />
            <span>
              {isAmharic
                ? 'የእኔ ቤተ-መጽሐፍት (My Shelf)'
                : isOromoo
                ? 'Kuusaa Kitaabota Koo'
                : 'My Library / Shelf'}
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            {isAmharic
              ? 'ያስቀመጧቸው መጻሕፍት እና በመሣሪያዎ ላይ የተጫኑ ቅጂዎች እዚህ ይታያሉ።'
              : 'Your bookmarked master guides and offline-cached reads live right here.'}
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-bold bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl shrink-0">
          <HardDrive className="w-3.5 h-3.5" />
          <span>
            {cachedIds.length} {isAmharic ? 'በመሣሪያዎ ላይ' : 'cached offline'}
          </span>
        </div>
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
              isAmharic ? 'በቤተ-መጽሐፍትዎ ውስጥ ይፈልጉ...' : 'Search your saved shelf...'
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
          <option value="all">{isAmharic ? 'ሁሉም ክፍሎች' : 'All Grades'}</option>
          {[6, 7, 8, 9, 10, 11, 12].map((g) => (
            <option key={g} value={g}>
              {isAmharic ? `${g}ኛ ክፍል` : `Grade ${g}`}
            </option>
          ))}
        </select>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-3">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-slate-200">
            {isAmharic
              ? 'ቤተ-መጽሐፍትዎ ባዶ ነው'
              : isOromoo
              ? 'Kuusaan kee duwwaadha'
              : 'Your shelf is empty'}
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {isAmharic
              ? 'መጻሕፍትን ከመደብር "አስቀምጥ" በመጫን እዚህ በፍጥነት ያግኙ።'
              : 'Save any Master Guide from the Store or open one to cache it for fast reading.'}
          </p>
          <button
            type="button"
            onClick={() => setCurrentTab('store')}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
          >
            <span>{isAmharic ? 'ወደ መደብር ሂድ' : 'Browse Free Guides'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBooks.map((book) => {
            const quizCount = getBookQuizCount(book);
            const isSaved = bookmarkedBookIds.includes(book.id);
            const isCached = cachedIds.includes(book.id);
            return (
              <div
                key={book.id}
                className="bg-slate-900 rounded-2xl border border-slate-800/90 hover:border-emerald-500/40 p-4 shadow-lg transition flex flex-col justify-between gap-4 group"
              >
                <div className="flex gap-3.5">
                  <BookCoverThumb book={book} language={language} />

                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black uppercase">
                        MASTER GUIDE
                      </span>
                      <span className="text-[11px] font-bold text-emerald-400">
                        {isAmharic ? `${book.grade}ኛ ክፍል` : `Grade ${book.grade}`}
                      </span>
                      {isCached && (
                        <span className="text-[10px] font-semibold text-sky-400">
                          · Offline ready
                        </span>
                      )}
                    </div>

                    <h3 className="font-extrabold text-sm text-slate-100 group-hover:text-emerald-300 transition line-clamp-2">
                      {getBookTitle(book, language)}
                    </h3>
                    {getBookSubtitle(book, language) && (
                      <p className="text-[11px] text-slate-400 line-clamp-2">
                        {getBookSubtitle(book, language)}
                      </p>
                    )}
                    <div className="text-[10px] text-slate-500">
                      {getBookChapterCount(book)} {isAmharic ? 'ምዕራፎች' : 'chapters'}
                      {quizCount > 0 ? ` · ${quizCount} ${isAmharic ? 'ጥያቄዎች' : 'Qs'}` : ''}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  {isSaved ? (
                    <button
                      type="button"
                      onClick={() => toggleBookmark(book.id)}
                      className="text-xs text-slate-400 hover:text-rose-400 flex items-center gap-1 font-semibold px-2 py-1.5 rounded-lg hover:bg-rose-950/30 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAmharic ? 'አስወግድ' : 'Remove'}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-medium">
                      {isAmharic ? 'በቅርቡ የተነበበ' : 'Recently cached'}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => openReader(book)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {isAmharic ? 'ያንብቡ' : isOromoo ? 'Dubbisi' : 'Read Free'}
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
