import { useEffect, useState } from 'react';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { DEFAULT_STYLE_PARTS, MY_STYLE_KEY, parseMyStyle, serializeMyStyle, type MyStyle } from './myStyle';

/** The sticker's current values of everything a style can carry (no part choice). */
export type StyleValues = Omit<MyStyle, 'parts'>;

interface UseMyStyleArgs {
  current: () => StyleValues;
  apply: (style: MyStyle) => void;
}

/**
 * "Mein Stil" (star in the editor's top bar): saves the look on the phone, applies
 * the switched-on parts to a sticker, and backs the overview where parts and values change.
 */
export function useMyStyle({ current, apply }: UseMyStyleArgs) {
  const [saved, setSaved] = useState<MyStyle | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);

  useEffect(() => {
    let active = true;
    WaStickerBridge.getAppValue(MY_STYLE_KEY)
      .then((raw) => active && setSaved(parseMyStyle(raw)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const store = (style: MyStyle) => {
    setSaved(style);
    haptic('success');
    WaStickerBridge.setAppValue(MY_STYLE_KEY, serializeMyStyle(style)).catch(() => {});
  };

  /** This sticker's values, keeping the parts chosen before. */
  const fromSticker = (): MyStyle => ({ ...current(), parts: saved?.parts ?? DEFAULT_STYLE_PARTS });

  return {
    saved,
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
    overviewOpen,
    openOverview: () => {
      setMenuOpen(false);
      setOverviewOpen(true);
    },
    closeOverview: () => setOverviewOpen(false),
    fromSticker,
    /** "Diesen Stil merken". */
    saveCurrent: () => {
      store(fromSticker());
      setMenuOpen(false);
    },
    /** Saved from the overview. */
    save: (style: MyStyle) => {
      store(style);
      setOverviewOpen(false);
    },
    /** "Meinen Stil anwenden". */
    apply: () => {
      setMenuOpen(false);
      if (!saved) return;
      haptic('snap');
      apply(saved);
    },
  };
}

export type MyStyleState = ReturnType<typeof useMyStyle>;
