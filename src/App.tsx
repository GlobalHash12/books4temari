/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { TelegramHeader } from './components/TelegramHeader';
import { BottomNav } from './components/BottomNav';
import { StorefrontView } from './components/StorefrontView';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';
import { BookReaderModal } from './components/BookReaderModal';
import { FloatingPromoBanner } from './components/FloatingPromoBanner';

const MainLayout: React.FC = () => {
  const { currentTab } = useApp();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      <TelegramHeader />

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 pb-36 transition-all duration-200">
        {currentTab === 'store' && <StorefrontView />}
        {currentTab === 'library' && <LibraryView />}
        {currentTab === 'settings' && <SettingsView />}
      </main>

      <FloatingPromoBanner />
      <BookReaderModal />
      <BottomNav />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
