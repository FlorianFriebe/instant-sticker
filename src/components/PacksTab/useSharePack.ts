import { useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { PackShareMode, ShareTarget } from '../../types';

/** State and native call of the "Pack teilen" sheet. */
export function useSharePack(packId: string, onError: (message: string) => void) {
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<PackShareMode>('packFile');
  const [withExtras, setWithExtras] = useState(true);
  const [target, setTarget] = useState<ShareTarget>('whatsapp');
  const [installed, setInstalled] = useState<ShareTarget[]>([]);
  const [busy, setBusy] = useState(false);

  const open = () => {
    setVisible(true);
    WaStickerBridge.getShareTargets()
      .then((list) => {
        setInstalled(list);
        setTarget(list[0] ?? 'more');
      })
      .catch(() => setTarget('more'));
  };

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await WaStickerBridge.sharePack(packId, mode, withExtras, target);
      setVisible(false);
    } catch (e) {
      setVisible(false);
      onError(e instanceof Error && e.message ? e.message : 'Das hat nicht geklappt.');
    } finally {
      setBusy(false);
    }
  };

  return {
    visible,
    open,
    close: () => setVisible(false),
    mode,
    setMode,
    withExtras,
    setWithExtras,
    target,
    setTarget,
    installed,
    busy,
    share,
  };
}

export type SharePackState = ReturnType<typeof useSharePack>;
