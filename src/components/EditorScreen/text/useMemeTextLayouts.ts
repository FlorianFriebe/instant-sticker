import { useEffect, useRef, useState } from 'react';
import { Dimensions, PixelRatio } from 'react-native';
import { WaStickerBridge } from '../../../native/waSticker';
import type { MemeTextItem, MemeTextLayout } from '../../../types';

/** Roughly the crop's width on screen in px (it fills the canvas outside the crop tab). */
const PIXEL_WIDTH = Math.round(Dimensions.get('window').width * PixelRatio.get());

/** Everything the native layout depends on (not the position). */
function layoutKey(item: MemeTextItem, aspect: number): string {
  return JSON.stringify([item.text, item.style, item.box.w, item.box.h, item.stretch, aspect.toFixed(4)]);
}

/**
 * Native rendering (picture, text size and line breaks) of every meme text, so
 * the editor shows exactly what the export draws. One request per text at a time; while
 * a box is dragged the last answer stays on screen until the next arrives.
 * Texts without an answer yet (or off Android) are missing from the result.
 */
export function useMemeTextLayouts(
  texts: MemeTextItem[],
  aspect: number
): Record<string, MemeTextLayout> {
  const [layouts, setLayouts] = useState<Record<string, MemeTextLayout>>({});
  const latest = useRef<{ texts: MemeTextItem[]; aspect: number }>({ texts, aspect });
  const busy = useRef(new Set<string>());
  const done = useRef(new Map<string, string>());

  useEffect(() => {
    latest.current = { texts, aspect };

    const request = (id: string) => {
      const item = latest.current.texts.find((t) => t.id === id);
      if (!item || busy.current.has(id)) return;
      const key = layoutKey(item, latest.current.aspect);
      if (done.current.get(id) === key) return;
      busy.current.add(id);
      WaStickerBridge.layoutMemeText(item, latest.current.aspect, PIXEL_WIDTH)
        .then((layout) => {
          done.current.set(id, key);
          setLayouts((prev) => ({ ...prev, [id]: { ...layout, boxW: item.box.w, boxH: item.box.h } }));
        })
        .catch(() => {
          // Off Android: the canvas falls back to an estimate.
          done.current.set(id, key);
        })
        .finally(() => {
          busy.current.delete(id);
          // The text may have changed while this request ran.
          request(id);
        });
    };

    // Pictures need no text layout.
    texts.forEach((t) => {
      if (!t.image) request(t.id);
    });
  }, [texts, aspect]);

  return layouts;
}
