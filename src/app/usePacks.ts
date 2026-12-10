import { useCallback, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { errorMessage } from '../errorMessage';
import { logHandledError } from '../native/crashLog';
import { WaStickerBridge } from '../native/waSticker';
import type { StickerPackInfo } from '../types';
import { markPackSynced } from './waSynced';

/** True when two pack lists hold exactly the same data (a reload that found no change). */
export function samePacks(a: readonly StickerPackInfo[], b: readonly StickerPackInfo[]): boolean {
  return a.length === b.length && JSON.stringify(a) === JSON.stringify(b);
}

/** All sticker packs plus the pack actions shared by the editor and the Packs tab. */
export function usePacks() {
  const [packs, setPacks] = useState<StickerPackInfo[]>([]);
  const [whatsAppMissing, setWhatsAppMissing] = useState(false);
  /** False until the first load finished (ok or not): the Packs tab shows grey cards meanwhile. */
  const [loaded, setLoaded] = useState(false);

  /** Loads the packs; the list, or null when it failed. */
  const loadPacks = useCallback(async (): Promise<StickerPackInfo[] | null> => {
    try {
      const list = await WaStickerBridge.getPacks();
      // Unchanged packs keep the old list, so the Packs tab does not redraw for nothing.
      setPacks((prev) => (samePacks(prev, list) ? prev : list));
      return list;
    } catch (e) {
      // Outside Android the bridge throws on purpose; on a phone tell the person.
      if (Platform.OS !== 'android') return null;
      logHandledError('Packs laden', e);
      Alert.alert('Packs konnten nicht geladen werden', 'Deine Sticker sind noch da. Zieh die Liste nach unten, um es nochmal zu versuchen.');
    } finally {
      setLoaded(true);
    }
    return null;
  }, []);
  const refreshPacks = useCallback(async () => {
    await loadPacks();
  }, [loadPacks]);

  /** Runs a pack change and shows the new list, or the error. */
  const update = async (change: () => Promise<StickerPackInfo[]>) => {
    try {
      setPacks(await change());
    } catch (err: unknown) {
      Alert.alert('Fehler', errorMessage(err));
    }
  };

  const createPack = (name: string, animated: boolean) =>
    update(() => WaStickerBridge.createPack(name, animated));
  const renamePack = (packId: string, newName: string) =>
    update(() => WaStickerBridge.renamePack(packId, newName));
  const deletePack = (packId: string) => update(() => WaStickerBridge.deletePack(packId));
  const deleteSticker = (packId: string, fileName: string) =>
    update(() => WaStickerBridge.deleteSticker(packId, fileName));
  const setPackTrayIcon = (packId: string, fileName: string) =>
    update(() => WaStickerBridge.setPackTrayIcon(packId, fileName));

  /** Opens WhatsApp's "add pack" dialog; true once WhatsApp confirms. */
  const activatePack = async (packId: string): Promise<boolean> => {
    try {
      const added = await WaStickerBridge.activatePackInWhatsApp(packId);
      const list = await loadPacks();
      // WhatsApp took the pack: its stickers now count as "drin" (pack view, "aktuell ✓").
      const pack = list?.find((p) => p.identifier === packId);
      if (added && pack) markPackSynced(pack);
      return added;
    } catch (err: unknown) {
      if (!(await WaStickerBridge.isWhatsAppInstalled())) {
        setWhatsAppMissing(true);
      } else {
        Alert.alert('WhatsApp', err instanceof Error && err.message ? err.message : 'Das Pack konnte nicht hinzugefügt werden.');
      }
      return false;
    }
  };

  return {
    packs,
    loaded,
    refreshPacks,
    createPack,
    renamePack,
    deletePack,
    deleteSticker,
    setPackTrayIcon,
    activatePack,
    whatsAppMissing,
    closeWhatsAppMissing: () => setWhatsAppMissing(false),
  };
}
