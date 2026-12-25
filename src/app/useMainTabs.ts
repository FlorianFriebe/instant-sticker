/** The open main tab and what the app asks its pages to do (open a pack, scroll up, new pack …). */
import { useCallback, useState } from 'react';
import type { MainTab } from '../components/BottomNav';
import type { WidgetRequest } from '../components/widgetRequest';
import type { StickerOpenRequest } from '../types';

interface PageRequests {
  /** Pack (and maybe a sticker large) to open on the Packs tab; `at` tells repeated requests apart. */
  open: StickerOpenRequest | null;
  /** Home "+" → "Neues Pack": time stamp the Packs tab reacts to with its new-pack sheet. */
  createPackAt: number | null;
  /** Tap on the bottom-nav tab that is already open: "Erstellen" scrolls up, "Packs" shows all packs. */
  reselectAt: Record<MainTab, number | null>;
}

const NOTHING: PageRequests = { open: null, createPackAt: null, reselectAt: { create: null, packs: null } };

export function useMainTabs(refreshPacks: () => Promise<void>) {
  const [activeTab, setActiveTab] = useState<MainTab>('create');
  const [requests, setRequests] = useState(NOTHING);

  // Reloading the packs waits until the pages have finished sliding (TabPager onSettled).
  const selectTab = useCallback((tab: MainTab) => setActiveTab(tab), []);
  const onTabSettled = useCallback(
    (tab: MainTab) => {
      if (tab === 'packs') void refreshPacks();
    },
    [refreshPacks]
  );

  const reselect = (tab: MainTab) =>
    setRequests((now) => ({ ...now, reselectAt: { ...now.reselectAt, [tab]: Date.now() } }));

  const requestNewPack = () => {
    setRequests((now) => ({ ...now, createPackAt: Date.now() }));
    setActiveTab('packs');
  };

  /** Opens a pack; older requests are dropped, or freshly mounted pages would follow them again. */
  const openPack = useCallback((packId: string, fileName: string | null) => {
    setRequests({ ...NOTHING, open: { packId, fileName, at: Date.now() } });
    setActiveTab('packs');
  }, []);

  /** Shows `tab`, with the Packs tab on the list of all packs. */
  const resetTo = (tab: MainTab) => {
    setRequests({ ...NOTHING, reselectAt: { create: null, packs: Date.now() } });
    setActiveTab(tab);
  };

  const openFromWidget = useCallback(
    (request: WidgetRequest) => {
      if (request.kind === 'sticker') openPack(request.packId, request.fileName);
      else setActiveTab(request.tab);
      if (request.kind === 'sticker' || request.tab === 'packs') void refreshPacks();
    },
    [openPack, refreshPacks]
  );

  return { activeTab, requests, selectTab, onTabSettled, reselect, requestNewPack, openPack, resetTo, openFromWidget };
}
