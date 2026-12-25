import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia, LoopRange } from '../../../types';
import { loadAutoLoopEnabled } from './autoLoopSetting';
import type { EditorSettings } from '../useEditorSettings';

/**
 * "Start und Ende erkennen": when a screen recording or a GIF opens and the crop
 * has been found, look for one clean loop of the GIF in it and preset the trim handles to it.
 * Skipped when switched off in Einstellungen or when the trim was already changed.
 * Returns the range it set (for the "Auto" label) while the trim still matches it.
 */
export function useAutoLoop(s: EditorSettings, media: LoadedMedia, restored = false): LoopRange | null {
  const [found, setFound] = useState<LoopRange | null>(null);
  const started = useRef(false);
  // The trim the editor opened with; a change before the result arrives wins.
  const initial = useRef({ start: s.trimStartMs, end: s.trimEndMs });
  const trimRef = useRef({ start: s.trimStartMs, end: s.trimEndMs });
  // Latest crop and setter without restarting the search on every render.
  const latest = useRef({ crop: s.crop, setTrimRange: s.setTrimRange });
  useEffect(() => {
    trimRef.current = { start: s.trimStartMs, end: s.trimEndMs };
    latest.current = { crop: s.crop, setTrimRange: s.setTrimRange };
  });
  const { autoCropDone } = s;

  useEffect(() => {
    if (restored || (media.kind !== 'video' && media.kind !== 'gif') || !autoCropDone || started.current) return;
    started.current = true;
    let active = true;
    void (async () => {
      if (!(await loadAutoLoopEnabled())) return;
      const loop = await WaStickerBridge.detectLoop(media.uri, latest.current.crop).catch(() => null);
      const t = trimRef.current;
      const untouched = t.start === initial.current.start && t.end === initial.current.end;
      if (!active || !loop || !untouched) return;
      latest.current.setTrimRange(loop.startMs, loop.endMs);
      setFound(loop);
    })();
    return () => {
      active = false;
    };
  }, [media.kind, media.uri, autoCropDone, restored]);

  const matches = found && s.trimStartMs === found.startMs && s.trimEndMs === found.endMs;
  return matches ? found : null;
}
