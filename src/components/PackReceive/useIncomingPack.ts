import { useEffect, useState } from 'react';
import { WaStickerBridge, waStickerEmitter } from '../../native/waSticker';
import type { IncomingPackInfo } from '../../types';
import { showError } from '../ui/appDialog';

interface UseIncomingPackArgs {
  /** Called after import with the new pack id and whether to add it to WhatsApp right away. */
  onImported: (packId: string, addToWhatsApp: boolean) => void;
}

/** Listens for received pack files and imports or discards them. */
export function useIncomingPack({ onImported }: UseIncomingPackArgs) {
  const [incoming, setIncoming] = useState<IncomingPackInfo | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const load = () =>
      WaStickerBridge.getIncomingPack()
        .then((res) => {
          if (!res) return;
          if ('error' in res) {
            showError('Pack nicht übernommen', res.error, 'Lass dir das Pack noch einmal schicken.');
            WaStickerBridge.discardIncomingPack().catch(() => {});
          } else {
            setIncoming(res);
          }
        })
        .catch(() => {
          // ignore outside Android runtime
        });
    load();
    const sub = waStickerEmitter?.addListener('onIncomingPack', load);
    return () => sub?.remove();
  }, []);

  const accept = async (addToWhatsApp: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const id = await WaStickerBridge.acceptIncomingPack();
      setIncoming(null);
      onImported(id, addToWhatsApp);
    } catch (e) {
      showError('Pack nicht übernommen', e, 'Lass dir das Pack noch einmal schicken.');
    } finally {
      setBusy(false);
    }
  };

  const discard = () => {
    setIncoming(null);
    WaStickerBridge.discardIncomingPack().catch(() => {});
  };

  return { incoming, busy, accept, discard };
}
