/** Sticker file size in whole KB, never below 1. */
export const formatKb = (sizeBytes: number) =>
  Math.max(1, Math.round(sizeBytes / 1024));

/** Size in MB with one German decimal, e.g. "8,4". */
export const formatMb = (sizeBytes: number) =>
  (Math.max(0.1, sizeBytes / (1024 * 1024))).toFixed(1).replace('.', ',');
