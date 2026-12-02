import { useEffect } from 'react';
import { WaStickerBridge, waStickerEmitter } from '../native/waSticker';
import type { MainTab } from './BottomNav';

const isTab = (value: unknown): value is MainTab => value === 'create' || value === 'packs';

/** Switches tabs when the app is opened from a homescreen-widget button. */
export function useWidgetTabRequests(onOpenTab: (tab: MainTab) => void) {
  useEffect(() => {
    WaStickerBridge.consumePendingTab()
      .then((tab) => {
        if (isTab(tab)) onOpenTab(tab);
      })
      .catch(() => {});
    const sub = waStickerEmitter?.addListener('onOpenTab', (tab: unknown) => {
      if (isTab(tab)) {
        onOpenTab(tab);
        WaStickerBridge.consumePendingTab().catch(() => {});
      }
    });
    return () => sub?.remove();
  }, [onOpenTab]);
}
