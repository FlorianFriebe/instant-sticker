/** Takes one animated source frame per loupe drag without touching the editor's still caches. */
import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../native/waSticker';
import type { LoadedMedia } from '../../types';

export function useLoupeFrame({ uri, kind, durationMs }: LoadedMedia, atMs: number, visible: boolean, session: number) {
  const [frame, setFrame] = useState<{ source: string; session: number; uri: string } | null>(null);
  const time = useRef(atMs);
  const gifStarted = useRef(0);
  useEffect(() => { time.current = atMs; }, [atMs]);
  useEffect(() => { gifStarted.current = Date.now(); }, [uri]);

  useEffect(() => {
    if (!visible || kind === 'static') return;
    let active = true;
    const position = kind === 'gif' && durationMs > 0 ? (Date.now() - gifStarted.current) % durationMs : time.current;
    WaStickerBridge.getCropLoupeFrame(uri, kind, Math.round(position)).then((picture) => {
      if (active && picture) setFrame({ source: uri, session, uri: picture });
    }).catch(() => {});
    return () => { active = false; };
  }, [uri, kind, durationMs, visible, session]);

  return frame?.source === uri && frame.session === session ? frame.uri : null;
}
