import {
  ADSGRAM_BLOCK_ID,
  CHAPTER_UNLOCK_DURATION_MS,
  MONETAG_ZONE_ID,
  PROMO_FALLBACK_SECONDS,
} from '../config/adsConfig';
import { safeGetItem, safeSetItem } from './safeLocalStorage';

const UNLOCKS_STORAGE_KEY = 'b4t_chapter_unlocks_v1';
const MONETAG_SCRIPT_ATTR = 'data-b4t-monetag-sdk';

type UnlockStore = Record<string, Record<string, number>>;

declare global {
  interface Window {
    Adsgram?: {
      init: (config: { blockId: string }) => {
        show: () => Promise<{ done?: boolean; state?: string; description?: string }>;
      };
    };
    Telegram?: {
      WebApp?: {
        ready?: () => void;
        expand?: () => void;
        initDataUnsafe?: {
          user?: {
            id?: number;
            first_name?: string;
            last_name?: string;
            username?: string;
          };
        };
      };
    };
    [key: string]: any;
  }
}

function readUnlockStore(now = Date.now()): UnlockStore {
  const raw = safeGetItem(UNLOCKS_STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const cleaned: UnlockStore = {};
    let mutated = false;

    for (const [bookId, chaptersMap] of Object.entries(parsed as Record<string, any>)) {
      if (!chaptersMap || typeof chaptersMap !== 'object') {
        mutated = true;
        continue;
      }
      const validEntries: Record<string, number> = {};
      for (const [chKey, expiresAt] of Object.entries(chaptersMap)) {
        const expNum = Number(expiresAt);
        if (Number.isFinite(expNum) && expNum > now) {
          validEntries[chKey] = expNum;
        } else {
          mutated = true;
        }
      }
      if (Object.keys(validEntries).length > 0) {
        cleaned[bookId] = validEntries;
      } else {
        mutated = true;
      }
    }

    if (mutated) {
      safeSetItem(UNLOCKS_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return {};
  }
}

function writeUnlockStore(store: UnlockStore): void {
  safeSetItem(UNLOCKS_STORAGE_KEY, JSON.stringify(store));
}

/**
 * Determine the required even unlock slot for a given chapter number (1-based).
 * - Chapter 1 is always free (returns null).
 * - Even chapter N (2, 4, 6...) requires slot N.
 * - Odd chapter N >= 3 (3, 5, 7...) requires preceding even slot N - 1.
 */
export function getRequiredUnlockChapterNumber(chapterNumber: number): number | null {
  const num = Math.max(1, Math.floor(Number(chapterNumber) || 1));
  if (num <= 1) return null;
  return num % 2 === 0 ? num : num - 1;
}

export function isChapterUnlocked(
  bookId: string,
  chapterNumber: number,
  now = Date.now()
): boolean {
  const requiredEven = getRequiredUnlockChapterNumber(chapterNumber);
  if (requiredEven === null) return true;
  if (!bookId) return false;
  const store = readUnlockStore(now);
  const exp = store[bookId]?.[String(requiredEven)];
  return typeof exp === 'number' && exp > now;
}

export function getChapterUnlockExpiresAt(
  bookId: string,
  chapterNumber: number,
  now = Date.now()
): number | null {
  const requiredEven = getRequiredUnlockChapterNumber(chapterNumber);
  if (requiredEven === null || !bookId) return null;
  const store = readUnlockStore(now);
  const exp = store[bookId]?.[String(requiredEven)];
  return typeof exp === 'number' && exp > now ? exp : null;
}

/**
 * Unlock Even chapter N (and automatically its next Odd sibling N+1) for 60 minutes.
 */
export function unlockChapterPair(
  bookId: string,
  chapterNumber: number
): { evenChapter: number; oddChapter: number; expiresAt: number } {
  const requiredEven = getRequiredUnlockChapterNumber(chapterNumber) ?? 2;
  const now = Date.now();
  const expiresAt = now + CHAPTER_UNLOCK_DURATION_MS;
  const store = readUnlockStore(now);
  if (!store[bookId]) {
    store[bookId] = {};
  }
  store[bookId][String(requiredEven)] = expiresAt;
  writeUnlockStore(store);
  return {
    evenChapter: requiredEven,
    oddChapter: requiredEven + 1,
    expiresAt,
  };
}

let monetagLoadPromise: Promise<boolean> | null = null;

/**
 * Dynamically load Monetag SDK (`https://libtl.com/sdk.js`) ONLY when MONETAG_ZONE_ID is configured.
 */
export function ensureMonetagSdkLoaded(): Promise<boolean> {
  if (!MONETAG_ZONE_ID || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  const sdkFnName = `show_${MONETAG_ZONE_ID}`;
  if (typeof window !== 'undefined' && typeof window[sdkFnName] === 'function') {
    return Promise.resolve(true);
  }
  if (monetagLoadPromise) return monetagLoadPromise;

  monetagLoadPromise = new Promise<boolean>((resolve) => {
    try {
      const existing = document.querySelector(`script[${MONETAG_SCRIPT_ATTR}]`);
      if (existing) {
        existing.addEventListener('load', () => resolve(typeof window[sdkFnName] === 'function'));
        existing.addEventListener('error', () => resolve(false));
        setTimeout(() => resolve(typeof window[sdkFnName] === 'function'), 4000);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://libtl.com/sdk.js';
      script.async = true;
      script.setAttribute('data-zone', MONETAG_ZONE_ID);
      script.setAttribute('data-sdk', sdkFnName);
      script.setAttribute(MONETAG_SCRIPT_ATTR, '1');
      script.onload = () => resolve(typeof window[sdkFnName] === 'function');
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    } catch {
      resolve(false);
    }
  });

  return monetagLoadPromise;
}

export type AdUnlockResult =
  | { unlocked: true; provider: 'adsgram' | 'monetag' | 'promo_fallback' }
  | { unlocked: false; reason: 'offline' | 'error' };

function runPromoFallback(onTick?: (secondsLeft: number) => void): Promise<void> {
  return new Promise((resolve) => {
    let remaining = PROMO_FALLBACK_SECONDS;
    onTick?.(remaining);
    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(timer);
        onTick?.(0);
        resolve();
      } else {
        onTick?.(remaining);
      }
    }, 1000);
  });
}

/**
 * Sequential rewarded ad waterfall (online only):
 * 1. AdsGram rewarded ad (if ADSGRAM_BLOCK_ID set)
 * 2. Monetag rewarded interstitial (if MONETAG_ZONE_ID set)
 * 3. 3-second promo fallback while online
 */
export async function showRewardedAdForUnlock(
  onFallbackTick?: (secondsLeft: number) => void
): Promise<AdUnlockResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { unlocked: false, reason: 'offline' };
  }

  // 1. Try AdsGram
  if (ADSGRAM_BLOCK_ID && typeof window !== 'undefined' && window.Adsgram?.init) {
    try {
      const controller = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });
      await controller.show();
      return { unlocked: true, provider: 'adsgram' };
    } catch (err) {
      console.info('AdsGram unavailable or skipped, trying Monetag fallback:', err);
    }
  }

  // 2. Fallback to Monetag Rewarded Interstitial
  if (MONETAG_ZONE_ID && typeof window !== 'undefined') {
    try {
      const loaded = await ensureMonetagSdkLoaded();
      const sdkFn = window[`show_${MONETAG_ZONE_ID}`];
      if (loaded && typeof sdkFn === 'function') {
        await sdkFn();
        return { unlocked: true, provider: 'monetag' };
      }
    } catch (err) {
      console.info('Monetag rewarded interstitial failed, using promo fallback:', err);
    }
  }

  // 3. Online 3-second promo fallback
  await runPromoFallback(onFallbackTick);
  return { unlocked: true, provider: 'promo_fallback' };
}

let inAppShownThisSession = false;

/**
 * Gentle Monetag In-App Interstitial triggered safely once per session
 * only when MONETAG_ZONE_ID is configured and user is online.
 */
export async function triggerGentleMonetagInApp(): Promise<void> {
  if (inAppShownThisSession) return;
  if (!MONETAG_ZONE_ID) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  try {
    const loaded = await ensureMonetagSdkLoaded();
    const sdkFn = typeof window !== 'undefined' ? window[`show_${MONETAG_ZONE_ID}`] : undefined;
    if (loaded && typeof sdkFn === 'function') {
      inAppShownThisSession = true;
      await sdkFn({
        type: 'inApp',
        inAppSettings: {
          frequency: 2,
          capping: 0.1,
          interval: 30,
          timeout: 5,
          everyPage: false,
        },
      });
    }
  } catch {
    // Non-blocking gentle interstitial
  }
}

export function formatRemainingMinutes(expiresAt: number, now = Date.now()): string {
  const diffMs = Math.max(0, expiresAt - now);
  const mins = Math.max(1, Math.ceil(diffMs / 60000));
  return `${mins}m`;
}
