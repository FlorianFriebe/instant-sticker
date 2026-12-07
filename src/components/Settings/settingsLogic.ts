/**
 * Pure helpers for "Einstellungen": the creator name WhatsApp shows ("Dein Name") and byte sizes ("Speicherplatz").
 */

/** App value holding "Dein Name"; same key as PackPublisher.KEY in Kotlin. */
export const PUBLISHER_KEY = 'packs.publisher';
/** What WhatsApp shows while no own name is set (stored in every pack). */
export const DEFAULT_PUBLISHER = 'Instant Sticker';
/** Long enough for a name or handle, short enough for WhatsApp's pack line. */
export const PUBLISHER_MAX_LENGTH = 40;

/** Name to save: trimmed and cut to [PUBLISHER_MAX_LENGTH]; null when empty (WhatsApp then shows the default). */
export function normalizePublisher(raw: string | null | undefined): string | null {
  const name = (raw ?? '').replace(/\s+/g, ' ').trim().slice(0, PUBLISHER_MAX_LENGTH).trim();
  return name.length > 0 ? name : null;
}

const UNITS = ['B', 'KB', 'MB', 'GB'] as const;

/** Size for people: "0 B", "840 KB", "12,3 MB", "1,2 GB" (German comma, one decimal from MB on). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  const digits = unit >= 2 && value < 100 ? 1 : 0;
  const text = value.toFixed(digits).replace('.', ',').replace(/,0$/, '');
  return `${text} ${UNITS[unit]}`;
}
