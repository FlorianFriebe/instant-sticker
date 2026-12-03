import { useEffect, useRef, useState } from 'react';
import { haptic } from '../../motion';
import { WaStickerBridge } from '../../native/waSticker';
import type { ShareFormat, ShareTarget, StickerItemInfo } from '../../types';

const TOAST_MS = 2200;

/** State and native calls of the "Sticker teilen" sheet. */
export function useShareSticker(packId: string | null, onRefresh: () => Promise<void> | void) {
  const [sticker, setSticker] = useState<StickerItemInfo | null>(null);
  const [format, setFormat] = useState<ShareFormat>('sticker');
  const [target, setTarget] = useState<ShareTarget>('whatsapp');
  const [installed, setInstalled] = useState<ShareTarget[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const toast = (text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), TOAST_MS);
  };

  const open = (s: StickerItemInfo) => {
    setSticker(s);
    setFormat('sticker');
    WaStickerBridge.getShareTargets()
      .then((list) => {
        setInstalled(list);
        setTarget(list[0] ?? 'more');
      })
      .catch(() => setTarget('more'));
  };

  const close = () => setSticker(null);

  const run = async (work: (pack: string, file: string) => Promise<string | null>) => {
    if (!packId || !sticker || busy) return;
    setBusy(true);
    try {
      const done = await work(packId, sticker.fileName);
      if (done) toast(done);
      setSticker(null);
    } catch (e) {
      toast(e instanceof Error && e.message ? e.message : 'Das hat nicht geklappt.');
    } finally {
      setBusy(false);
    }
  };

  const share = () =>
    run(async (pack, file) => {
      await WaStickerBridge.shareSticker(pack, file, format, target);
      return null;
    });

  const saveToGallery = () =>
    run(async (pack, file) => {
      await WaStickerBridge.saveStickerToGallery(pack, file, format);
      return 'In der Galerie gesichert';
    });

  const copyToPack = (targetPackId: string, targetName: string) =>
    run(async (pack, file) => {
      await WaStickerBridge.copyStickerToPack(pack, file, targetPackId);
      haptic('add');
      await onRefresh();
      return `Kopie in „${targetName}“ gespeichert`;
    });

  return {
    sticker,
    format,
    setFormat,
    target,
    setTarget,
    installed,
    busy,
    message,
    open,
    close,
    share,
    saveToGallery,
    copyToPack,
    toast,
  };
}

export type ShareStickerState = ReturnType<typeof useShareSticker>;
