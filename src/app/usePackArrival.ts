/** "Zum Pack" without a hard cut: the pack page is laid out under the finished sticker first (#427). */
import { type RefObject, useEffect, useRef, useState } from 'react';
import type { MainTab } from '../components/BottomNav';
import { measureTogether, type ViewHandle, type WindowRect } from '../motion';
import { Motion } from '../theme';
import type { CreateStickerResult } from '../types';

/** The new sticker on its way into the pack page. */
export interface ArrivingSticker {
  fileName: string;
  /** Its tile in the grid; stays empty until the sticker has landed on it. */
  tile: RefObject<ViewHandle | null>;
}

interface Arrival {
  packId: string;
  sticker: ArrivingSticker;
  /** Tab to go back to when the editor is used again instead. */
  tabBefore: MainTab;
  /** The pack page is laid out, now the gallery beside it may follow (one long block would stop the sticker). */
  galleryDue: boolean;
  /** The editor is hidden, the pack page shows as soon as the save flow fades. */
  revealed: boolean;
}

interface UsePackArrivalArgs {
  activeTab: MainTab;
  openPack: (packId: string, fileName: string | null) => void;
  resetTo: (tab: MainTab) => void;
  closeEditor: () => Promise<unknown>;
  refreshPacks: () => Promise<void>;
}

export function usePackArrival({ activeTab, openPack, resetTo, closeEditor, refreshPacks }: UsePackArrivalArgs) {
  const [arrival, setArrival] = useState<Arrival | null>(null);
  /** "Startseite": the editor is hidden, the main screen shows as soon as the save flow fades. */
  const [homeRevealed, setHomeRevealed] = useState(false);
  const leaving = useRef(false);
  const shellRef = useRef<ViewHandle>(null);
  const tileRef = useRef<ViewHandle>(null);

  const galleryWaits = arrival !== null && !arrival.galleryDue && !arrival.revealed;
  useEffect(() => {
    if (!galleryWaits) return;
    const timer = setTimeout(() => setArrival((now) => now && { ...now, galleryDue: true }), Motion.quickGlideMs);
    return () => clearTimeout(timer);
  }, [galleryWaits]);

  const prepare = (result: CreateStickerResult, revealed: boolean) => {
    const { packIdentifier: packId, stickerFileName: fileName } = result;
    if (arrival?.packId === packId && arrival.sticker.fileName === fileName) {
      if (revealed !== arrival.revealed) setArrival({ ...arrival, revealed });
      return;
    }
    setArrival({
      packId,
      sticker: { fileName, tile: tileRef },
      tabBefore: arrival?.tabBefore ?? activeTab,
      galleryDue: false,
      revealed,
    });
    openPack(packId, null);
  };

  /** The finished sticker is on screen, or no longer (null: back to editing). */
  const onSaved = (result: CreateStickerResult | null) => {
    if (leaving.current) return;
    if (result) {
      prepare(result, false);
    } else if (arrival) {
      setArrival(null);
      resetTo(arrival.tabBefore);
    }
  };

  /** Hides the editor behind the save flow; answers with the new sticker's place on the pack page. */
  const reveal = (result: CreateStickerResult): Promise<WindowRect | null> => {
    leaving.current = true;
    prepare(result, true);
    return measureTogether(tileRef, shellRef);
  };

  /** Closes the editor; animations and the reload of the packs only start now. */
  const close = async () => {
    leaving.current = true;
    await closeEditor();
    leaving.current = false;
    setArrival(null);
    setHomeRevealed(false);
    await refreshPacks();
  };

  /** Hides the editor behind the save flow and brings the main screen up under it. */
  const revealHome = () => {
    leaving.current = true;
    setHomeRevealed(true);
    resetTo('create');
  };

  const closeToHome = () => {
    resetTo('create');
    return close();
  };

  return { arrival, homeRevealed, shellRef, onSaved, revealHome, reveal, close, closeToHome };
}
