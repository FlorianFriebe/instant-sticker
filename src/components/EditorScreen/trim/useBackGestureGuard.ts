import { type ComponentRef, useCallback, useEffect, useRef } from 'react';
import type { View } from 'react-native';
import { WaStickerBridge } from '../../../native/waSticker';
import { Motion, Space } from '../../../theme';

/**
 * Keeps Android's edge back gesture (left and right) away from a control near the
 * screen edge, such as the trim strip: attach `ref` and `onLayout` to its view.
 * The band also covers `Space.xl` above and below (time bubble, sloppy fingers).
 * Call `remeasure` after the view may have moved without a layout (sheet drag).
 */
export function useBackGestureGuard() {
  const ref = useRef<ComponentRef<typeof View>>(null);

  const remeasure = useCallback(() => {
    ref.current?.measureInWindow((_x, y, _w, h) => {
      if (h > 0) WaStickerBridge.setBackGestureGuard(y - Space.xl, h + 2 * Space.xl);
    });
  }, []);

  useEffect(() => {
    // The tool sheet may still be sliding in when the strip first lays out.
    const t = setTimeout(remeasure, Motion.gestureGuardSettleMs);
    return () => {
      clearTimeout(t);
      WaStickerBridge.setBackGestureGuard(0, 0);
    };
  }, [remeasure]);

  return { ref, onLayout: remeasure, remeasure };
}
