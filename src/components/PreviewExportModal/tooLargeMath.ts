/** WhatsApp limit for animated stickers (KB). */
export const ANIMATED_LIMIT_KB = 500;

/** Keep a little headroom: aim for 90 % of the limit. */
const TARGET_SHARE = 0.9;

/**
 * Share (0..1) of the current trim range to keep so the sticker should fit,
 * assuming size grows linearly with length. Never below 20 %.
 */
export function shortenRatio(sizeKb: number, limitKb = ANIMATED_LIMIT_KB): number {
  if (sizeKb <= 0) return 1;
  return Math.max(0.2, Math.min(1, (limitKb * TARGET_SHARE) / sizeKb));
}

/** "2,2 s" in German notation. */
export const formatSecondsDe = (ms: number): string =>
  `${(Math.max(0, ms) / 1000).toFixed(1).replace('.', ',')} s`;
