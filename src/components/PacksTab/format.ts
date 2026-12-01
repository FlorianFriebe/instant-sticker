/** Sticker file size in whole KB, never below 1. */
export const formatKb = (sizeBytes: number) =>
  Math.max(1, Math.round(sizeBytes / 1024));
