import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { purgeLegacyBooksCache } from './services/safeLocalStorage';
import './index.css';

// Immediately remove any legacy 5MB-overflowing books cache key before rendering
purgeLegacyBooksCache();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
