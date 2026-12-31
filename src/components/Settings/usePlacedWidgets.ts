/** The widgets on the home screen for the settings; read again when the app comes back or its colour changes. */
import { useCallback, useEffect, useState } from 'react';
import { useAppActive } from '../../app/useAppActive';
import { WaStickerBridge } from '../../native/waSticker';
import { useTheme } from '../../ThemeContext';
import type { PlacedWidget } from '../../types';

export function usePlacedWidgets() {
  const active = useAppActive();
  const { colorWay } = useTheme();
  /** Null until the first answer. */
  const [widgets, setWidgets] = useState<PlacedWidget[] | null>(null);
  useEffect(() => {
    if (!active) return;
    let current = true;
    WaStickerBridge.getPlacedWidgets()
      .then((list) => {
        if (current) setWidgets(list);
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [active, colorWay]);
  const open = useCallback((id: number) => {
    WaStickerBridge.openWidgetSettings(id).catch(() => undefined);
  }, []);
  return { widgets, open };
}
