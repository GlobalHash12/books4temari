import {
  ADSGRAM_BLOCK_ID,
  ensureMonetagLoaded,
  initMonetagInAppInterstitial,
  MONETAG_ZONE_ID,
} from '../config/adsConfig';

export type AdUnlockAttemptResult =
  | { status: 'unlocked'; provider: 'adsgram' | 'monetag' }
  | { status: 'needs_fallback_timer' }
  | { status: 'offline' };

const AD_TIMEOUT_MS = 20000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine;
}

/**
 * Rewarded Unlock flow (strictly online only):
 * 1. Check `navigator.onLine === true`; never run fallback offline.
 * 2. First try AdsGram Rewarded (`window.Adsgram.init({ blockId: '67567' }).show()`).
 * 3. If AdsGram fails, times out, or has no fill, fall back to Monetag Rewarded Interstitial (`await window.show_12558808()`).
 * 4. Only if both fail/time out while online, signal `needs_fallback_timer` for the 3-second promo fallback.
 */
export async function attemptRewardedAd(): Promise<AdUnlockAttemptResult> {
  if (!isOnline()) {
    return { status: 'offline' };
  }

  // 1. Try AdsGram Rewarded
  const adsgramId = ADSGRAM_BLOCK_ID.trim();
  const adsgramSdk = typeof window !== 'undefined' ? (window as any).Adsgram : undefined;
  if (adsgramId && adsgramSdk && typeof adsgramSdk.init === 'function') {
    try {
      const controller = adsgramSdk.init({ blockId: adsgramId });
      if (controller && typeof controller.show === 'function') {
        const res = await withTimeout<any>(
          Promise.resolve(controller.show()),
          AD_TIMEOUT_MS,
          'AdsGram'
        );
        if (res?.done !== false) {
          return { status: 'unlocked', provider: 'adsgram' };
        }
      }
    } catch (err) {
      console.info('AdsGram unavailable or no fill, trying Monetag:', err);
    }
  }

  if (!isOnline()) {
    return { status: 'offline' };
  }

  // 2. Fallback to Monetag Rewarded Interstitial
  const monetagZone = MONETAG_ZONE_ID.trim();
  if (monetagZone) {
    try {
      const loaded = await ensureMonetagLoaded(8000);
      const showFn =
        loaded && typeof window !== 'undefined'
          ? (window as any)[`show_${monetagZone}`]
          : undefined;
      if (typeof showFn === 'function') {
        await withTimeout<unknown>(
          Promise.resolve(showFn()),
          AD_TIMEOUT_MS,
          'Monetag'
        );
        return { status: 'unlocked', provider: 'monetag' };
      }
    } catch (err) {
      console.info('Monetag unavailable or timed out, using online promo fallback:', err);
    }
  }

  if (!isOnline()) {
    return { status: 'offline' };
  }

  return { status: 'needs_fallback_timer' };
}

export { initMonetagInAppInterstitial };
