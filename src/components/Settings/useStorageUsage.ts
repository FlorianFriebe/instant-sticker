/** "Speicherplatz": measures packs and cache when the settings open and empties the cache on request. */
import { useCallback, useEffect, useState } from 'react';
import { haptic } from '../../motion';
import { logHandledError } from '../../native/crashLog';
import { WaStickerBridge } from '../../native/waSticker';
import type { StorageUsage } from '../../types';

export function useStorageUsage(visible: boolean) {
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [clearing, setClearing] = useState(false);
  /** Bytes the last "Zwischenspeicher leeren" freed; null before. */
  const [freed, setFreed] = useState<number | null>(null);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    WaStickerBridge.getStorageUsage()
      .then((next) => {
        if (!active) return;
        setUsage(next);
        setFreed(null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const clear = useCallback(async () => {
    setClearing(true);
    try {
      const bytes = await WaStickerBridge.clearCache();
      setFreed(bytes);
      haptic('success');
      setUsage(await WaStickerBridge.getStorageUsage());
    } catch (e) {
      logHandledError('Zwischenspeicher leeren', e);
    } finally {
      setClearing(false);
    }
  }, []);

  return { usage, clearing, freed, clear };
}
