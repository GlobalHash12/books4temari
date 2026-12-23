import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Book, LanguageCode } from '../types';
import { getBookCover, getBookTitle } from '../utils/bookHelpers';

interface BookCoverThumbProps {
  book: Book;
  language: LanguageCode;
  variant?: 'card' | 'compact';
}

export const BookCoverThumb: React.FC<BookCoverThumbProps> = ({
  book,
  language,
  variant = 'card',
}) => {
  const cover = getBookCover(book);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [cover]);

  const showImage = Boolean(cover && failedSrc !== cover);

  if (variant === 'compact') {
    return (
      <div className="w-12 h-16 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0 flex items-center justify-center relative shadow-sm">
        {showImage ? (
          <img
            src={cover}
            alt={getBookTitle(book, language)}
            loading="lazy"
            onError={() => setFailedSrc(cover || null)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${
              book.accentColor || 'from-blue-600 to-indigo-900'
            } flex flex-col items-center justify-center text-white/80 p-1 text-center`}
          >
            <BookOpen className="w-4 h-4 text-white/70 mb-0.5" />
            <span className="text-[9px] font-black">{book.grade}ኛ</span>
          </div>
        )}
        <span className="absolute top-0 left-0 right-0 bg-amber-500 text-slate-950 text-[6px] font-black tracking-wider text-center leading-tight py-[1px] uppercase shadow-sm">
          MASTER GUIDE
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-20 h-28 rounded-xl overflow-hidden shrink-0 shadow-lg border border-amber-400/35 bg-slate-950">
      {showImage ? (
        <img
          src={cover}
          alt={getBookTitle(book, language)}
          loading="lazy"
          onError={() => setFailedSrc(cover || null)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${book.accentColor} p-2 pt-5 flex flex-col justify-between`}
        >
          <span className="text-[10px] font-black tracking-tight text-white/95">
            G-{book.grade}
          </span>
          <BookOpen className="w-6 h-6 text-white/85 self-center" />
          <span className="text-[9px] font-bold text-amber-200 uppercase truncate">
            {book.subjectAm || book.subjectKey}
          </span>
        </div>
      )}

      {/* Bold MASTER GUIDE overlay badge on every cover */}
      <div className="absolute top-0 left-0 right-0 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 text-[8px] font-black tracking-[0.06em] uppercase text-center py-0.5 px-1 shadow-md border-b border-amber-700/40 select-none">
        MASTER GUIDE
      </div>
    </div>
  );
};
