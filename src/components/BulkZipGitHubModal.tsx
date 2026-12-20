import React, { useState } from 'react';
import JSZip from 'jszip';
import { X, Upload, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { safeGetItem, safeSetItem } from '../services/safeLocalStorage';

const DEFAULT_REPO = 'GlobalHash12/books4temari';
const PAT_STORAGE_KEY = 'b4t_gh_pat';
const REPO_STORAGE_KEY = 'b4t_gh_repo';
const REPO_REGEX = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;

interface BulkZipGitHubModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function normalizeZipPath(rawPath: string): string | null {
  if (!rawPath || rawPath.includes('\0')) return null;
  let cleaned = rawPath.replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/^\/+/, '').trim();
  if (!cleaned || cleaned.startsWith('__MACOSX/') || cleaned.endsWith('/.DS_Store') || cleaned === '.DS_Store') {
    return null;
  }
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((p) => p === '..' || p === '.')) {
    return null;
  }
  cleaned = parts.join('/');

  if (cleaned.startsWith('public/books/')) {
    return cleaned;
  }
  if (cleaned.startsWith('books/')) {
    return `public/${cleaned}`;
  }
  return `public/books/${cleaned}`;
}

async function githubRequest<T>(
  url: string,
  pat: string,
  init?: RequestInit,
  maxRetries = 3
): Promise<T> {
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${pat}`,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
          ...(init?.headers || {}),
        },
      });
      if (!res.ok) {
        const bodyText = await res.text().catch(() => '');
        const msg = `GitHub HTTP ${res.status}: ${bodyText || res.statusText}`;
        if (res.status >= 400 && res.status < 500 && res.status !== 403 && res.status !== 429) {
          throw new Error(msg);
        }
        throw new Error(msg);
      }
      return (await res.json()) as T;
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, attempt * 800));
      }
    }
  }
  throw lastError || new Error('GitHub request failed');
}

export const BulkZipGitHubModal: React.FC<BulkZipGitHubModalProps> = ({ isOpen, onClose }) => {
  const [repo, setRepo] = useState<string>(() => safeGetItem(REPO_STORAGE_KEY) || DEFAULT_REPO);
  const [pat, setPat] = useState<string>(() => safeGetItem(PAT_STORAGE_KEY) || '');
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [successText, setSuccessText] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setSuccessText(null);

    const trimmedRepo = repo.trim();
    const trimmedPat = pat.trim();

    if (!REPO_REGEX.test(trimmedRepo)) {
      setErrorText('Repo must match owner/repo (e.g., GlobalHash12/books4temari).');
      return;
    }
    if (!trimmedPat) {
      setErrorText('Please enter your GitHub Personal Access Token.');
      return;
    }
    if (!zipFile) {
      setErrorText('Please choose a .zip file first.');
      return;
    }

    safeSetItem(REPO_STORAGE_KEY, trimmedRepo);
    safeSetItem(PAT_STORAGE_KEY, trimmedPat);

    setIsUploading(true);
    try {
      setStatusText('Reading ZIP archive...');
      const arrayBuf = await zipFile.arrayBuffer();
      const zip = await JSZip.loadAsync(arrayBuf);

      const entries: Array<{ path: string; file: JSZip.JSZipObject }> = [];
      zip.forEach((relativePath, zipEntry) => {
        if (zipEntry.dir) return;
        const normalized = normalizeZipPath(relativePath);
        if (normalized) {
          entries.push({ path: normalized, file: zipEntry });
        }
      });

      if (entries.length === 0) {
        throw new Error('No valid files found inside the selected ZIP.');
      }

      const apiBase = `https://api.github.com/repos/${trimmedRepo}`;

      setStatusText('Fetching main branch reference...');
      const refData = await githubRequest<{ object: { sha: string } }>(
        `${apiBase}/git/ref/heads/main`,
        trimmedPat
      );
      const latestCommitSha = refData.object.sha;

      const commitData = await githubRequest<{ tree: { sha: string } }>(
        `${apiBase}/git/commits/${latestCommitSha}`,
        trimmedPat
      );
      const baseTreeSha = commitData.tree.sha;

      // Upload blobs in batches of 4 with retry
      const BATCH_SIZE = 4;
      const treeEntries: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];

      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        const batch = entries.slice(i, i + BATCH_SIZE);
        setStatusText(`Uploading files ${Math.min(i + batch.length, entries.length)} / ${entries.length}...`);

        const uploaded = await Promise.all(
          batch.map(async (entry) => {
            const base64Content = await entry.file.async('base64');
            const blobRes = await githubRequest<{ sha: string }>(
              `${apiBase}/git/blobs`,
              trimmedPat,
              {
                method: 'POST',
                body: JSON.stringify({
                  content: base64Content,
                  encoding: 'base64',
                }),
              },
              3
            );
            return {
              path: entry.path,
              mode: '100644' as const,
              type: 'blob' as const,
              sha: blobRes.sha,
            };
          })
        );

        treeEntries.push(...uploaded);
      }

      setStatusText('Creating Git tree...');
      const newTree = await githubRequest<{ sha: string }>(
        `${apiBase}/git/trees`,
        trimmedPat,
        {
          method: 'POST',
          body: JSON.stringify({
            base_tree: baseTreeSha,
            tree: treeEntries,
          }),
        }
      );

      setStatusText('Creating commit on main...');
      const newCommit = await githubRequest<{ sha: string }>(
        `${apiBase}/git/commits`,
        trimmedPat,
        {
          method: 'POST',
          body: JSON.stringify({
            message: `Import ${treeEntries.length} book assets from ${zipFile.name}`,
            tree: newTree.sha,
            parents: [latestCommitSha],
          }),
        }
      );

      setStatusText('Updating main branch...');
      await githubRequest(`${apiBase}/git/refs/heads/main`, trimmedPat, {
        method: 'PATCH',
        body: JSON.stringify({
          sha: newCommit.sha,
          force: false,
        }),
      });

      setStatusText('');
      setSuccessText(`Uploaded ${treeEntries.length} files to ${trimmedRepo} (main).`);
    } catch (err: any) {
      setStatusText('');
      setErrorText(err?.message || 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        if (!isUploading) onClose();
      }}
    >
      <form
        onSubmit={handleUpload}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-white">Bulk ZIP to GitHub</h2>
          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer disabled:opacity-40"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Repo</label>
            <input
              type="text"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              disabled={isUploading}
              placeholder={DEFAULT_REPO}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">GitHub PAT</label>
            <input
              type="password"
              value={pat}
              onChange={(e) => setPat(e.target.value)}
              disabled={isUploading}
              placeholder="ghp_..."
              autoComplete="off"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">ZIP File</label>
            <input
              type="file"
              accept=".zip,application/zip"
              disabled={isUploading}
              onChange={(e) => setZipFile(e.target.files?.[0] || null)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 file:mr-2.5 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-800 file:text-amber-300 file:text-[11px] file:font-bold"
              required
            />
          </div>
        </div>

        {statusText && (
          <div className="flex items-center gap-2 text-xs text-sky-300 bg-sky-950/50 border border-sky-700/50 rounded-xl px-3 py-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span className="truncate">{statusText}</span>
          </div>
        )}

        {successText && (
          <div className="flex items-start gap-2 text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-700/50 rounded-xl px-3 py-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successText}</span>
          </div>
        )}

        {errorText && (
          <div className="flex items-start gap-2 text-xs text-rose-300 bg-rose-950/50 border border-rose-700/50 rounded-xl px-3 py-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="break-words">{errorText}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isUploading}
          className="w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>{isUploading ? 'Uploading...' : 'Upload ZIP to GitHub'}</span>
        </button>
      </form>
    </div>
  );
};
