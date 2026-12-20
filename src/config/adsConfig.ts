/**
 * Ad monetization configuration for Books4Temari.
 * Populate these IDs before deploying to production on Cloudflare Pages.
 */
export const ADSGRAM_BLOCK_ID = '';
export const MONETAG_ZONE_ID = '';

export const TELEGRAM_CHANNEL_URL = 'https://t.me/Books4Temari';

// Unlocking an even chapter grants access to BOTH N and N+1 for 60 minutes.
export const CHAPTER_UNLOCK_DURATION_MS = 60 * 60 * 1000;

// Fallback promo countdown when ad networks are unavailable/unconfigured while online.
export const PROMO_FALLBACK_SECONDS = 3;
