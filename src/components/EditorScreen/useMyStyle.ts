import { useEffect, useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { MY_STYLE_KEY, parseMyStyle, serializeMyStyle, type MyStyle } from './myStyle';

interface UseMyStyleArgs {
  current: () => MyStyle;
  apply: (style: MyStyle) => void;
}

/** "Mein Stil": saves the current look on the phone and applies it to a sticker. */
export function useMyStyle({ current, apply }: UseMyStyleArgs) {
  const [saved, setSaved] = useState<MyStyle | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    let active = true;
    WaStickerBridge.getAppValue(MY_STYLE_KEY)
      .then((raw) => active && setSaved(parseMyStyle(raw)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const save = () => {
    const style = current();
    setSaved(style);
    setJustSaved(true);
    haptic('success');
    WaStickerBridge.setAppValue(MY_STYLE_KEY, serializeMyStyle(style)).catch(() => {});
  };

  return {
    hasSaved: saved !== null,
    justSaved,
    save,
    apply: () => {
      if (!saved) return;
      setJustSaved(false);
      haptic('snap');
      apply(saved);
    },
  };
}
