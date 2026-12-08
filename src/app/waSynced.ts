/**
 * Remembers which stickers each pack had when it last went to WhatsApp (app value "waSynced"),
 * so the pack view can say "3 neue Sticker noch nicht drin" or "In WhatsApp aktuell".
 */
import { useEffect, useSyncExternalStore } from 'react';
import { WaStickerBridge } from '../native/waSticker';
import type { StickerPackInfo } from '../types';
import { packChanges, parseSynced, type PackChanges, type SyncedPacks } from './waSyncedMath';

const KEY = 'waSynced';

let synced: SyncedPacks = {};
let loaded = false;
const listeners = new Set<() => void>();

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

function load() {
  if (loaded) return;
  loaded = true;
  WaStickerBridge.getAppValue(KEY)
    .then((raw) => {
      synced = { ...parseSynced(raw), ...synced };
      for (const l of listeners) l();
    })
    .catch(() => undefined);
}

/** Real sticker files of a pack (placeholders are not sent to WhatsApp). */
const filesOf = (pack: StickerPackInfo) => pack.stickers.filter((s) => !s.isPlaceholder).map((s) => s.fileName);

/** Call after WhatsApp took the pack: its stickers now count as "drin". */
export function markPackSynced(pack: StickerPackInfo) {
  synced = { ...synced, [pack.identifier]: filesOf(pack) };
  for (const l of listeners) l();
  WaStickerBridge.setAppValue(KEY, JSON.stringify(synced)).catch(() => undefined);
}

/** Changes of [pack] since it last went to WhatsApp from this phone; null = not known. */
export function usePackChanges(pack: StickerPackInfo): PackChanges | null {
  useEffect(load, []);
  const all = useSyncExternalStore(subscribe, () => synced);
  return packChanges(filesOf(pack), all[pack.identifier]);
}
