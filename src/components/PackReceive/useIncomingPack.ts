import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { WaStickerBridge, waStickerEmitter } from '../../native/waSticker';
import type { IncomingPackInfo } from '../../types';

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
            Alert.alert('Pack empfangen', res.error);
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
      Alert.alert('Pack empfangen', e instanceof Error ? e.message : 'Das Pack konnte nicht übernommen werden.');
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
