import React from 'react';
import { useApp } from '../context/AppContext';
import { BookOpen, BookMarked, Settings } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { currentTab, setCurrentTab, language, bookmarkedBookIds } = useApp();
  const isAmharic = language === 'am';
  const isOromoo = language === 'om';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900/98 backdrop-blur-md border-t border-slate-800 py-1.5 px-3 shadow-2xl safe-area-pb">
      <div className="max-w-md mx-auto grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setCurrentTab('store')}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition cursor-pointer ${
            currentTab === 'store'
              ? 'text-amber-400 bg-amber-500/10 font-bold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <BookOpen className={`w-5 h-5 mb-0.5 transition-transform ${currentTab === 'store' ? 'scale-110' : ''}`} />
          <span className="text-[11px] tracking-tight">
            {isAmharic ? 'መደብር' : isOromoo ? 'Kitaabota' : 'Store'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('library')}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition cursor-pointer ${
            currentTab === 'library'
              ? 'text-emerald-400 bg-emerald-500/10 font-bold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <div className="relative">
            <BookMarked className={`w-5 h-5 mb-0.5 transition-transform ${currentTab === 'library' ? 'scale-110' : ''}`} />
            {bookmarkedBookIds.length > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black flex items-center justify-center">
                {bookmarkedBookIds.length}
              </span>
            )}
          </div>
          <span className="text-[11px] tracking-tight">
            {isAmharic ? 'ቤተ-መጽሐፍት' : isOromoo ? 'Kuusaa Koo' : 'My Library'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('settings')}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition cursor-pointer ${
            currentTab === 'settings'
              ? 'text-indigo-400 bg-indigo-500/10 font-bold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Settings className={`w-5 h-5 mb-0.5 transition-transform ${currentTab === 'settings' ? 'scale-110' : ''}`} />
          <span className="text-[11px] tracking-tight">
            {isAmharic ? 'ቅንብሮች' : isOromoo ? 'Qindaa’ina' : 'Settings'}
          </span>
        </button>
      </div>
    </nav>
  );
};
