import { useCallback, useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { LoadedMedia, LoopRange } from '../../../types';
import { loadAutoLoopEnabled } from './autoLoopSetting';
import type { EditorSettings } from '../useEditorSettings';

/** The search for the GIF's loop: not started, running, done with or without a result. */
export type LoopStatus = 'idle' | 'searching' | 'found' | 'none';

export interface LoopSearch {
  status: LoopStatus;
  /** One run of the GIF, or null. */
  loop: LoopRange | null;
  /** "1 Durchlauf": looks (again), from [fromMs] on, and sets the handles to what it finds. */
  search: (fromMs?: number) => void;
}

/**
 * "Start und Ende erkennen": when a screen recording or a GIF opens and the crop
 * has been found, look for one clean loop of the GIF in it and preset the trim handles to it.
 * Skipped when switched off in Einstellungen or when the trim was already changed;
 * "1 Durchlauf" in the timeline starts the same search by hand.
 */
export function useAutoLoop(s: EditorSettings, media: LoadedMedia, restored = false): LoopSearch {
  const [status, setStatus] = useState<LoopStatus>('idle');
  const [loop, setLoop] = useState<LoopRange | null>(null);
  const started = useRef(false);
  const run = useRef(0);
  // The trim the editor opened with; a change before the result arrives wins.
  const initial = useRef({ start: s.trimStartMs, end: s.trimEndMs });
  const trimRef = useRef({ start: s.trimStartMs, end: s.trimEndMs });
  // Latest crop and setter without restarting the search on every render.
  const latest = useRef({ crop: s.crop, setTrimRange: s.setTrimRange });
  useEffect(() => {
    trimRef.current = { start: s.trimStartMs, end: s.trimEndMs };
    latest.current = { crop: s.crop, setTrimRange: s.setTrimRange };
  });
  useEffect(() => () => { run.current = -1; }, []);
  const { autoCropDone } = s;

  const look = useCallback(async (fromMs: number, automatic: boolean) => {
    const mine = ++run.current;
    setStatus('searching');
    const found = await WaStickerBridge.detectLoop(media.uri, latest.current.crop, fromMs).catch(() => null);
    if (run.current !== mine) return;
    setLoop(found);
    // Nobody asked for the automatic search, so it stays quiet when it finds nothing.
    setStatus(found ? 'found' : automatic ? 'idle' : 'none');
    if (!found) return;
    const t = trimRef.current;
    if (automatic && (t.start !== initial.current.start || t.end !== initial.current.end)) return;
    latest.current.setTrimRange(found.startMs, found.endMs);
  }, [media.uri]);

  useEffect(() => {
    if (restored || (media.kind !== 'video' && media.kind !== 'gif') || !autoCropDone || started.current) return;
    started.current = true;
    void loadAutoLoopEnabled().then((on) => {
      if (on && run.current === 0) void look(0, true);
    });
  }, [media.kind, autoCropDone, restored, look]);

  // Another area of the recording: its GIF has a length of its own, unless the trim was set by hand.
  const seenArea = useRef(s.gifArea);
  useEffect(() => {
    const before = seenArea.current;
    if (s.gifArea === null || s.gifArea === before) return;
    seenArea.current = s.gifArea;
    if (before === null || !started.current) return;
    const { start, end } = trimRef.current;
    const { start: firstStart, end: firstEnd } = initial.current;
    const byItself = loop !== null && start === loop.startMs && end === loop.endMs;
    if (!byItself && (start !== firstStart || end !== firstEnd)) return;
    void loadAutoLoopEnabled().then((on) => {
      if (!on) return;
      latest.current.setTrimRange(firstStart, firstEnd);
      void look(0, true);
    });
  }, [s.gifArea, loop, look]);

  const search = useCallback((fromMs = 0) => { void look(fromMs, false); }, [look]);
  return { status, loop, search };
}
