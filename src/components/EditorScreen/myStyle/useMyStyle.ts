import { useEffect, useRef, useState } from 'react';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { livePreview, restoreStyle } from './livePreview';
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
  // Tablet: "Mein Stil" inside the settings card, the sticker shows the draft live.
  const [panelOpen, setPanelOpen] = useState(false);
  const before = useRef<StyleValues | null>(null);
  const leavePanel = (restore: boolean) => {
    if (restore && before.current) apply(restoreStyle(before.current));
    before.current = null;
    setPanelOpen(false);
  };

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
    panelOpen,
    /** Tablet: opens "Mein Stil" in the settings card instead of the menu. */
    openPanel: () => {
      before.current = current();
      setPanelOpen(true);
    },
    /** The draft changed: show it on the sticker (only parts that can be put back exactly). */
    previewPanel: (draft: MyStyle) => apply(livePreview(draft)),
    /** Back without applying: the sticker returns to how it was. */
    closePanel: () => leavePanel(true),
    /** "Speichern" in the card: keeps the style for new stickers, this sticker stays as it was. */
    savePanel: (style: MyStyle) => {
      store(style);
      leavePanel(true);
    },
    /** "Auf diesen Sticker anwenden". */
    applyPanel: (style: MyStyle) => {
      haptic('snap');
      leavePanel(false);
      apply(style);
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
