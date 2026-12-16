/** Connects a held sticker's native view to the Android drag session. */
import { useEffect, useRef, useState } from 'react';
import { findNodeHandle, useWindowDimensions } from 'react-native';
import { haptic, type ViewHandle } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';

export function useStickerDragWindow(): boolean {
  const { width, height } = useWindowDimensions();
  const [multiWindow, setMultiWindow] = useState(false);
  useEffect(() => {
    let current = true;
    WaStickerBridge.isStickerDragMultiWindow()
      .then((enabled) => { if (current) setMultiWindow(enabled); })
      .catch(() => undefined);
    return () => { current = false; };
  }, [width, height]);
  return multiWindow;
}

export function useStickerDragOut(packId?: string) {
  const active = useRef<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const start = async (fileName: string, view: ViewHandle | null, multiWindowOnly: boolean) => {
    if (!packId || !view || active.current) return false;
    const tag = findNodeHandle(view);
    if (tag == null) return false;
    active.current = fileName;
    setDragging(fileName);
    haptic('dragStart');
    try {
      return await WaStickerBridge.startStickerDrag(tag, packId, fileName, multiWindowOnly);
    } catch {
      return false;
    } finally {
      active.current = null;
      setDragging(null);
    }
  };
  return { start, dragging };
}
