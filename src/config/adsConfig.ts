/**
 * Ad Network Configuration for Books4Temari (መጻሕፍት ለተማሪ)
 *
 * Fill in your production IDs below before deploying to Cloudflare Pages:
 * - ADSGRAM_BLOCK_ID: Rewarded video / task block ID from AdsGram publisher dashboard.
 * - MONETAG_ZONE_ID: Zone ID from Monetag (Telegram Mini App SDK).
 *
 * When IDs are empty (e.g. during preview/staging) or ad SDKs fail while online,
 * the app falls back to a 3-second promo countdown overlay.
 * Offline unlocking is always blocked.
 */
export const ADSGRAM_BLOCK_ID = '';
export const MONETAG_ZONE_ID = '';

export const TELEGRAM_CHANNEL_HANDLE = '@Books4Temari';
export const TELEGRAM_BOT_HANDLE = '@Books4Temari_Bot';
export const TELEGRAM_CHANNEL_URL = 'https://t.me/Books4Temari';
export const TELEGRAM_BOT_URL = 'https://t.me/Books4Temari_Bot';

export const UNLOCK_DURATION_MS = 60 * 60 * 1000; // 1 hour

const MONETAG_SCRIPT_ID = 'books4temari-monetag-sdk';
let monetagLoadPromise: Promise<boolean> | null = null;
let monetagInterstitialStarted = false;

/**
 * Dynamically loads the Monetag Telegram Mini App SDK (`https://libtl.com/sdk.js`)
 * ONLY when MONETAG_ZONE_ID is configured.
 */
export function ensureMonetagLoaded(): Promise<boolean> {
  if (!MONETAG_ZONE_ID.trim() || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (typeof window !== 'undefined' && typeof (window as any)[`show_${MONETAG_ZONE_ID}`] === 'function') {
    return Promise.resolve(true);
  }
  if (monetagLoadPromise) return monetagLoadPromise;

  monetagLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.getElementById(MONETAG_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = MONETAG_SCRIPT_ID;
    script.src = 'https://libtl.com/sdk.js';
    script.async = true;
    script.setAttribute('data-zone', MONETAG_ZONE_ID.trim());
    script.setAttribute('data-sdk', `show_${MONETAG_ZONE_ID.trim()}`);
    script.onload = () => resolve(true);
    script.onerror = () => {
      monetagLoadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return monetagLoadPromise;
}

/**
 * Starts Monetag In-App Interstitials gently when MONETAG_ZONE_ID is configured and user is online.
 */
export async function initMonetagInAppInterstitial(): Promise<void> {
  if (
    monetagInterstitialStarted ||
    !MONETAG_ZONE_ID.trim() ||
    typeof window === 'undefined' ||
    (typeof navigator !== 'undefined' && !navigator.onLine)
  ) {
    return;
  }

  const loaded = await ensureMonetagLoaded();
  if (!loaded) return;

  const showFn = (window as any)[`show_${MONETAG_ZONE_ID.trim()}`];
  if (typeof showFn !== 'function') return;

  try {
    monetagInterstitialStarted = true;
    await showFn({
      type: 'inApp',
      inAppSettings: {
        frequency: 2,
        capping: 0.1,
        interval: 60,
        timeout: 10,
        everyPage: false,
      },
    });
  } catch {
    // Non-fatal: interstitial may be suppressed by network or ad blocker
  }
}
