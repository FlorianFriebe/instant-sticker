/**
 * Which stickers of a pack WhatsApp already has: the app remembers the sticker files of each pack
 * when it was last sent to WhatsApp, and compares them with the pack now. Pure, no React.
 */

/** Pack id → sticker file names at the last successful "In WhatsApp aktualisieren". */
export type SyncedPacks = Record<string, string[]>;

/** What changed since the last time the pack went to WhatsApp. */
export interface PackChanges {
  added: number;
  removed: number;
}

/** Reads the stored JSON; anything broken counts as "nothing known". */
export function parseSynced(raw: string | null): SyncedPacks {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const out: SyncedPacks = {};
    for (const [id, list] of Object.entries(data as Record<string, unknown>)) {
      if (Array.isArray(list)) out[id] = list.filter((f): f is string => typeof f === 'string');
    }
    return out;
  } catch {
    return {};
  }
}

/** New and removed stickers against the last sync; null when this pack was never synced here. */
export function packChanges(files: string[], synced: string[] | undefined): PackChanges | null {
  if (!synced) return null;
  const before = new Set(synced);
  const now = new Set(files);
  return {
    added: files.filter((f) => !before.has(f)).length,
    removed: synced.filter((f) => !now.has(f)).length,
  };
}

/** Second line under "In WhatsApp aktualisieren", e.g. "3 neue Sticker noch nicht drin". */
export function changesLabel(c: PackChanges | null): string {
  if (!c) return 'Neue Sticker zu WhatsApp schicken';
  if (c.added === 1) return '1 neuer Sticker noch nicht drin';
  if (c.added > 1) return `${c.added} neue Sticker noch nicht drin`;
  if (c.removed > 0) return 'Gelöschte Sticker noch drin';
  return '';
}

/** What a pack card says about WhatsApp, and whether tapping "aktualisieren" would bring something new. */
export interface PackWhatsApp {
  label: string;
  pending: boolean;
}

/** State of a pack in WhatsApp for lists: only "In WhatsApp" when nothing is known to be missing there. */
export function packWhatsApp(addedToWhatsApp: boolean, stickerCount: number, c: PackChanges | null): PackWhatsApp {
  if (stickerCount === 0) return { label: 'Noch leer', pending: false };
  if (!addedToWhatsApp) return { label: 'Noch nicht in WhatsApp', pending: true };
  if (c && c.added === 1) return { label: '1 neuer fehlt in WhatsApp', pending: true };
  if (c && c.added > 1) return { label: `${c.added} neue fehlen in WhatsApp`, pending: true };
  if (c && c.removed > 0) return { label: 'Gelöschte noch in WhatsApp', pending: true };
  return { label: 'In WhatsApp', pending: false };
}

/** WhatsApp takes a pack from three stickers on; below that grey placeholders fill the gap. */
export const WHATSAPP_MIN_STICKERS = 3;

/** Line under the WhatsApp button while the pack is smaller than WhatsApp wants it; empty = nothing to say. */
export function smallPackHint(stickerCount: number): string {
  if (stickerCount === 0 || stickerCount >= WHATSAPP_MIN_STICKERS) return '';
  return 'WhatsApp braucht mindestens 3 Sticker. Bis dahin füllen graue Platzhalter das Pack auf.';
}
