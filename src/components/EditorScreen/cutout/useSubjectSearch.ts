/** Finds the subjects of the photo once, quietly in the background, so cutting out is instant. */
import { useEffect, useRef, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import type { SubjectCutoutResult } from '../../../types';
import { CUTOUT_SMOOTH_RULER } from '../editorOptions';

/** `none` = nothing found in the picture; `failed` = the recognition is not ready (yet). */
export type SearchState = 'idle' | 'busy' | 'found' | 'none' | 'failed';

/** Wait after the photo opened, so the editor's first moments stay smooth. */
const EARLY_MS = 700;

export function useSubjectSearch(uri: string, early: boolean, restored: SubjectCutoutResult | null) {
  const [found, setFound] = useState<SubjectCutoutResult | null>(restored);
  const [state, setState] = useState<SearchState>(restored ? 'found' : 'idle');
  const [message, setMessage] = useState<string | null>(null);
  const run = useRef<Promise<SubjectCutoutResult | null> | null>(null);

  /** Searches once; later calls get the same result, a failed search is tried again. */
  const search = (): Promise<SubjectCutoutResult | null> => {
    if (found) return Promise.resolve(found);
    if (run.current) return run.current;
    setState('busy');
    setMessage(null);
    const mine: Promise<SubjectCutoutResult | null> = WaStickerBridge.findSubjects(uri, CUTOUT_SMOOTH_RULER.reset).then(
      (res) => {
        if (run.current !== mine) return null;
        setFound(res);
        setState('found');
        return res;
      },
      (e: unknown) => {
        if (run.current !== mine) return null;
        run.current = null;
        const empty = (e as { code?: string } | null)?.code === 'CUTOUT_EMPTY';
        setState(empty ? 'none' : 'failed');
        setMessage(empty ? null : e instanceof Error ? e.message : 'Freistellen hat nicht geklappt.');
        return null;
      }
    );
    run.current = mine;
    return mine;
  };

  useEffect(() => {
    if (!early || state !== 'idle') return;
    const timer = setTimeout(() => void search(), EARLY_MS);
    return () => clearTimeout(timer);
    // `search` only depends on what is listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [early, uri, state]);

  return {
    found,
    state,
    message,
    search,
    /** The photo changed (turned, other frame): what was found no longer fits. */
    forget: () => {
      run.current = null;
      setFound(null);
      setState('idle');
      setMessage(null);
    },
  };
}
