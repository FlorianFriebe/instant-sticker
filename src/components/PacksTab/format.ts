/** Sticker file size in whole KB, never below 1. */
export const formatKb = (sizeBytes: number) =>
  Math.max(1, Math.round(sizeBytes / 1024));

/** Size in MB with one German decimal, e.g. "8,4". */
export const formatMb = (sizeBytes: number) =>
  (Math.max(0.1, sizeBytes / (1024 * 1024))).toFixed(1).replace('.', ',');

/** WhatsApp allows at most 30 stickers per pack. */
export const PACK_MAX = 30;

/** Fill bar of a pack card: share filled (0..1), "27/30", and whether the number fits inside the orange part. */
export function packFill(count: number): { share: number; label: string; inside: boolean } {
  const share = Math.max(0, Math.min(1, count / PACK_MAX));
  return { share, label: `${count}/${PACK_MAX}`, inside: share >= 0.25 };
}

/** Second line of a pack card: "Animiert · In WhatsApp" or "Statisch · Noch nicht in WhatsApp". */
export function packSubline(animated: boolean, inWhatsApp: boolean): string {
  return `${animated ? 'Animiert' : 'Statisch'} · ${inWhatsApp ? 'In WhatsApp' : 'Noch nicht in WhatsApp'}`;
}
