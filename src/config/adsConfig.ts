/**
 * Ad Network Configuration for Books4Temari (መጻሕፍት ለተማሪ)
 *
 * Production IDs:
 * - ADSGRAM_BLOCK_ID: Rewarded ad block ID from AdsGram dashboard.
 * - MONETAG_ZONE_ID: Zone ID from Monetag Telegram Mini App SDK.
 *
 * Offline unlocking is strictly blocked.
 * Only when online and both AdsGram & Monetag fail or time out does the app
 * run the graceful 3-second promo countdown fallback.
 */
export const ADSGRAM_BLOCK_ID = '67567';
export const MONETAG_ZONE_ID = '12558808';

export const TELEGRAM_CHANNEL_HANDLE = '@Books4Temari';
export const TELEGRAM_BOT_HANDLE = '@Books4Temari_Bot';
export const TELEGRAM_CHANNEL_URL = 'https://t.me/Books4Temari';
export const TELEGRAM_BOT_URL = 'https://t.me/Books4Temari_Bot';

export const UNLOCK_DURATION_MS = 60 * 60 * 1000; // 1 hour

export const MONETAG_IN_APP_SETTINGS = {
  type: 'inApp' as const,
  inAppSettings: {
    frequency: 1,
    capping: 0.25,
    interval: 180,
    timeout: 20,
    everyPage: false,
  },
};

const MONETAG_SCRIPT_ID = 'books4temari-monetag-sdk';
let monetagLoadPromise: Promise<boolean> | null = null;
let monetagInterstitialStarted = false;

function getMonetagShowFn(): ((...args: any[]) => Promise<unknown>) | undefined {
  if (typeof window === 'undefined' || !MONETAG_ZONE_ID.trim()) return undefined;
  const fn = (window as any)[`show_${MONETAG_ZONE_ID.trim()}`];
  return typeof fn === 'function' ? fn : undefined;
}

/**
 * Ensures the Monetag SDK (`https://libtl.com/sdk.js`) is ready.
 * Reuses the `<script data-zone="12558808">` tag from `index.html` without duplicating it.
 */
export function ensureMonetagLoaded(timeoutMs = 8000): Promise<boolean> {
  if (!MONETAG_ZONE_ID.trim() || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (getMonetagShowFn()) {
    return Promise.resolve(true);
  }
  if (monetagLoadPromise) return monetagLoadPromise;

  const zone = MONETAG_ZONE_ID.trim();

  monetagLoadPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (!ok) monetagLoadPromise = null;
      resolve(ok);
    };

    const timer = window.setTimeout(() => {
      finish(Boolean(getMonetagShowFn()));
    }, timeoutMs);

    const existing =
      (document.getElementById(MONETAG_SCRIPT_ID) as HTMLScriptElement | null) ||
      (document.querySelector(`script[data-zone="${zone}"]`) as HTMLScriptElement | null) ||
      (document.querySelector('script[src*="libtl.com/sdk.js"]') as HTMLScriptElement | null);

    if (existing) {
      if (getMonetagShowFn()) {
        finish(true);
        return;
      }
      existing.addEventListener('load', () => finish(Boolean(getMonetagShowFn())), { once: true });
      existing.addEventListener('error', () => finish(false), { once: true });
      // Also poll briefly in case the async script finished just before listeners attached
      const poll = window.setInterval(() => {
        if (getMonetagShowFn()) {
          window.clearInterval(poll);
          finish(true);
        } else if (settled) {
          window.clearInterval(poll);
        }
      }, 250);
      return;
    }

    const script = document.createElement('script');
    script.id = MONETAG_SCRIPT_ID;
    script.src = 'https://libtl.com/sdk.js';
    script.async = true;
    script.setAttribute('data-zone', zone);
    script.setAttribute('data-sdk', `show_${zone}`);
    script.onload = () => finish(Boolean(getMonetagShowFn()));
    script.onerror = () => finish(false);
    document.head.appendChild(script);
  });

  return monetagLoadPromise;
}

/**
 * Safely triggers Monetag In-App Interstitial once after startup with gentle frequency capping.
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

  monetagInterstitialStarted = true;

  try {
    const ready = getMonetagShowFn() ? true : await ensureMonetagLoaded(10000);
    if (!ready) return;

    const showFn = getMonetagShowFn();
    if (typeof showFn !== 'function') return;

    await showFn(MONETAG_IN_APP_SETTINGS);
  } catch {
    // Non-fatal: interstitial may be suppressed by network, capping, or ad blocker
  }
}
