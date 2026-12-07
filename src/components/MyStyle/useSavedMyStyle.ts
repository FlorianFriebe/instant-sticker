/** "Mein Stil" from the settings: loads, saves and deletes the saved style without a sticker open. */
import { useCallback, useEffect, useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import { MY_STYLE_KEY, parseMyStyle, serializeMyStyle, type MyStyle } from '../EditorScreen/myStyle/myStyle';

/** Reloads whenever [visible] turns true (the settings open), so edits from the editor show up. */
export function useSavedMyStyle(visible: boolean) {
  const [saved, setSaved] = useState<MyStyle | null>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    WaStickerBridge.getAppValue(MY_STYLE_KEY)
      .then((raw) => active && setSaved(parseMyStyle(raw)))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const save = useCallback((style: MyStyle) => {
    setSaved(style);
    haptic('success');
    WaStickerBridge.setAppValue(MY_STYLE_KEY, serializeMyStyle(style)).catch(() => {});
  }, []);

  const remove = useCallback(() => {
    setSaved(null);
    WaStickerBridge.setAppValue(MY_STYLE_KEY, null).catch(() => {});
  }, []);

  return { saved, save, remove };
}
