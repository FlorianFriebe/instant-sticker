import { useEffect } from 'react';
import { WaStickerBridge, waStickerEmitter } from '../native/waSticker';
import { parseWidgetRequest, type WidgetRequest } from './widgetRequest';

/** Opens a tab or a sticker when the app is opened from a homescreen widget. */
export function useWidgetTabRequests(onRequest: (request: WidgetRequest) => void) {
  useEffect(() => {
    WaStickerBridge.consumePendingTab()
      .then((raw) => {
        const request = parseWidgetRequest(raw);
        if (request) onRequest(request);
      })
      .catch(() => {});
    const sub = waStickerEmitter?.addListener('onOpenTab', (raw: unknown) => {
      const request = parseWidgetRequest(raw);
      if (request) {
        onRequest(request);
        WaStickerBridge.consumePendingTab().catch(() => {});
      }
    });
    return () => sub?.remove();
  }, [onRequest]);
}
