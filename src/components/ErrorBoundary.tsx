import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { purgeLegacyBooksCache } from '../services/safeLocalStorage';
import { clearAllIndexedDbCache } from '../services/indexedDbCache';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: '',
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Uncaught application error:', error, info);
    this.setState({
      componentStack: info.componentStack || '',
    });
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleResetCacheAndReload = async (): Promise<void> => {
    purgeLegacyBooksCache();
    await clearAllIndexedDbCache();
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const message = this.state.error?.message || 'An unexpected application error occurred.';

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-slate-900 border border-rose-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white">
                ችግር ተፈጥሯል · Application Error
              </h1>
              <p className="text-xs text-slate-400">
                The application encountered an unexpected error instead of crashing silently.
              </p>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Error Message
            </div>
            <pre className="text-xs text-rose-200 font-mono whitespace-pre-wrap break-words leading-relaxed">
              {message}
            </pre>
            {this.state.componentStack && (
              <details className="pt-2 border-t border-slate-800/80">
                <summary className="text-[11px] text-slate-400 cursor-pointer hover:text-slate-200">
                  Technical details
                </summary>
                <pre className="mt-2 text-[10px] text-slate-400 font-mono whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                  {this.state.componentStack.trim()}
                </pre>
              </details>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 px-4 rounded-xl text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>እንደገና ጫን · Reload App</span>
            </button>
            <button
              type="button"
              onClick={this.handleResetCacheAndReload}
              className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 px-4 rounded-xl text-xs sm:text-sm border border-slate-700 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>Clear Offline Cache & Reload</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
