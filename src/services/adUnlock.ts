import {
  ADSGRAM_BLOCK_ID,
  ensureMonetagLoaded,
  MONETAG_ZONE_ID,
  UNLOCK_DURATION_MS,
} from '../config/adsConfig';
import { safeGetItem, safeSetItem } from './safeLocalStorage';

const AD_UNLOCKS_STORAGE_KEY = 'books4temari_ad_unlocks_v1';

type UnlockStore = Record<string, number>;

function readUnlockStore(): UnlockStore {
  const raw = safeGetItem(AD_UNLOCKS_STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const now = Date.now();
    const clean: UnlockStore = {};
    let mutated = false;
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > now) {
        clean[k] = v;
      } else {
        mutated = true;
      }
    }
    if (mutated) {
      safeSetItem(AD_UNLOCKS_STORAGE_KEY, JSON.stringify(clean));
    }
    return clean;
  } catch {
    return {};
  }
}

function writeUnlockStore(store: UnlockStore): void {
  safeSetItem(AD_UNLOCKS_STORAGE_KEY, JSON.stringify(store));
}

export function buildChapterPairUnlockKey(bookId: string, evenChapterNumber: number): string {
  return `ch_${bookId}_${evenChapterNumber}`;
}

export function buildExamTiersUnlockKey(bookId: string): string {
  return `quiz_tiers_${bookId}`;
}

/**
 * Given a 1-based chapterNumber, returns the even chapter number that unlocks it
 * under sequential alternating unlocking:
 * - Chapter 1: null (ALWAYS free)
 * - Even chapter N (2, 4, 6...): N (unlocks N and N+1 for 1 hour)
 * - Higher odd chapter N (3, 5, 7...): N - 1 (stays locked until preceding even chapter is unlocked)
 */
export function getRequiredUnlockChapterNumber(chapterNumber: number): number | null {
  if (chapterNumber <= 1) return null;
  return chapterNumber % 2 === 0 ? chapterNumber : chapterNumber - 1;
}

export function isChapterUnlocked(
  bookId: string,
  chapterNumber: number,
  now = Date.now()
): boolean {
  const requiredEven = getRequiredUnlockChapterNumber(chapterNumber);
  if (requiredEven === null) return true;
  const store = readUnlockStore();
  const expiry = store[buildChapterPairUnlockKey(bookId, requiredEven)] || 0;
  return expiry > now;
}

export function getChapterUnlockRemainingMs(
  bookId: string,
  chapterNumber: number,
  now = Date.now()
): number {
  const requiredEven = getRequiredUnlockChapterNumber(chapterNumber);
  if (requiredEven === null) return 0;
  const store = readUnlockStore();
  const expiry = store[buildChapterPairUnlockKey(bookId, requiredEven)] || 0;
  return Math.max(0, expiry - now);
}

export function grantChapterPairUnlock(bookId: string, evenChapterNumber: number): number {
  const normalizedEven = evenChapterNumber % 2 === 0 ? evenChapterNumber : Math.max(2, evenChapterNumber - 1);
  const expiresAt = Date.now() + UNLOCK_DURATION_MS;
  const store = readUnlockStore();
  store[buildChapterPairUnlockKey(bookId, normalizedEven)] = expiresAt;
  writeUnlockStore(store);
  return expiresAt;
}

export function isExamTiersUnlocked(bookId: string, now = Date.now()): boolean {
  const store = readUnlockStore();
  const expiry = store[buildExamTiersUnlockKey(bookId)] || 0;
  return expiry > now;
}

export function getExamTiersUnlockRemainingMs(bookId: string, now = Date.now()): number {
  const store = readUnlockStore();
  const expiry = store[buildExamTiersUnlockKey(bookId)] || 0;
  return Math.max(0, expiry - now);
}

export function grantExamTiersUnlock(bookId: string): number {
  const expiresAt = Date.now() + UNLOCK_DURATION_MS;
  const store = readUnlockStore();
  store[buildExamTiersUnlockKey(bookId)] = expiresAt;
  writeUnlockStore(store);
  return expiresAt;
}

export function countActiveUnlocksForBook(bookId: string, now = Date.now()): number {
  const store = readUnlockStore();
  let count = 0;
  for (const [k, expiry] of Object.entries(store)) {
    if (expiry > now && (k.startsWith(`ch_${bookId}_`) || k === buildExamTiersUnlockKey(bookId))) {
      count += 1;
    }
  }
  return count;
}

export function formatRemainingTime(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  if (totalMinutes >= 60) return '60m';
  return `${totalMinutes}m`;
}

export type AdUnlockAttemptResult =
  | { status: 'unlocked'; provider: 'adsgram' | 'monetag' }
  | { status: 'needs_fallback_timer' }
  | { status: 'offline' };

/**
 * Checks connectivity strictly first.
 * NEVER grants or triggers fallback offline!
 * When online:
 *  1. Attempts AdsGram if ADSGRAM_BLOCK_ID is configured & SDK is available.
 *  2. Attempts Monetag if MONETAG_ZONE_ID is configured & SDK loads.
 *  3. If both are unconfigured or fail while online, signals `needs_fallback_timer`
 *     so the UI can run the 3-second promo countdown fallback.
 */
export async function attemptRewardedAd(): Promise<AdUnlockAttemptResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline' };
  }

  // 1. Try AdsGram
  const adsgramId = ADSGRAM_BLOCK_ID.trim();
  const adsgramSdk = typeof window !== 'undefined' ? (window as any).Adsgram : undefined;
  if (adsgramId && adsgramSdk && typeof adsgramSdk.init === 'function') {
    try {
      const controller = adsgramSdk.init({ blockId: adsgramId });
      if (controller && typeof controller.show === 'function') {
        const res = await controller.show();
        if (res?.done !== false) {
          return { status: 'unlocked', provider: 'adsgram' };
        }
      }
    } catch (err) {
      console.info('AdsGram ad unavailable, checking next option:', err);
    }
  }

  // Re-check online before trying next provider
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline' };
  }

  // 2. Try Monetag
  const monetagZone = MONETAG_ZONE_ID.trim();
  if (monetagZone) {
    try {
      const loaded = await ensureMonetagLoaded();
      const showFn =
        loaded && typeof window !== 'undefined'
          ? (window as any)[`show_${monetagZone}`]
          : undefined;
      if (typeof showFn === 'function') {
        await showFn();
        return { status: 'unlocked', provider: 'monetag' };
      }
    } catch (err) {
      console.info('Monetag ad unavailable, falling back to promo countdown:', err);
    }
  }

  // Re-check online strictly before permitting 3-second promo fallback
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline' };
  }

  return { status: 'needs_fallback_timer' };
}
