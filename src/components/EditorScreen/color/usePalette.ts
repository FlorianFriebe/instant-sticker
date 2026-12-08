/**
 * The user's own colour squares, shared by every colour row of the editor and kept in
 * the app (app value "palette"), so changed squares are there next time too.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { PALETTE } from '../editorOptions';
import { parsePalette, withSlot } from './paletteMath';

const KEY = 'palette';
const DEFAULTS = PALETTE.map((c) => c.hex);

let palette: string[] = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

const emit = (next: string[]) => {
  palette = next;
  for (const l of listeners) l();
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

const save = () => {
  WaStickerBridge.setAppValue(KEY, JSON.stringify(palette)).catch(() => undefined);
};

function load() {
  if (loaded) return;
  loaded = true;
  WaStickerBridge.getAppValue(KEY)
    .then((raw) => {
      if (raw != null) emit(parsePalette(raw, DEFAULTS));
    })
    .catch(() => undefined);
}

/** Label of a square: the default colour's name while unchanged, else its hex code. */
export function paletteLabel(index: number, hex: string): string {
  const d = PALETTE[index];
  return d && d.hex.toUpperCase() === hex.toUpperCase() ? d.label : hex;
}

/** Current squares plus changing one (live while the picker moves) and going back to the defaults. */
export function usePalette() {
  useEffect(load, []);
  const current = useSyncExternalStore(subscribe, () => palette);
  return {
    palette: current,
    defaults: DEFAULTS,
    /** Shows the new colour at once; `persist` stores it (when the picker is done). */
    setSlot: (index: number, hex: string, persist = true) => {
      emit(withSlot(palette, index, hex));
      if (persist) save();
    },
    reset: () => {
      emit(DEFAULTS);
      save();
    },
    save,
  };
}
