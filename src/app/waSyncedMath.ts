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
