/**
 * Chat preview (tablet): the real sticker, rendered natively a moment after the last change, so the
 * user sees it at phone-chat size. Animated stickers wait a little longer (rendering costs more).
 */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia, StickerStyleConfig } from '../../../types';

const WAIT_STILL_MS = 600;
const WAIT_MOVING_MS = 1500;

export interface ChatPreviewState {
  frames: string[];
  frameMs: number;
  busy: boolean;
}

export function useChatPreview(
  media: LoadedMedia,
  config: StickerStyleConfig,
  animated: boolean,
  enabled: boolean
): ChatPreviewState {
  const [state, setState] = useState<ChatPreviewState>({ frames: [], frameMs: 0, busy: false });
  // Re-render only when a setting really changed (the config object is new on every render).
  const key = JSON.stringify(config);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const timer = setTimeout(
      () => {
        setState((s) => ({ ...s, busy: true }));
        WaStickerBridge.renderStickerPreview(media.uri, media.kind, config)
          .then((r) => {
            if (live) setState({ frames: r.frames, frameMs: r.frameDurationMs, busy: false });
          })
          .catch(() => {
            if (live) setState((s) => ({ ...s, busy: false }));
          });
      },
      animated ? WAIT_MOVING_MS : WAIT_STILL_MS
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // `key` stands for `config`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, media.uri, media.kind, animated, enabled]);
  return state;
}
