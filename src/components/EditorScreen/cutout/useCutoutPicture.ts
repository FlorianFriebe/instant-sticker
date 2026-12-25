/** The cut-out picture on the canvas: asks for a new one when something changes and tracks which strokes it has. */
import { useEffect, useState } from 'react';
import { WaStickerBridge } from '../../../native/waSticker';
import { createCutoutQueue, type CutoutJob, type CutoutPicture } from './cutoutQueue';
import { pendingStrokes } from './cutoutMath';

/** Pause after the last change before the picture is made in full size. */
const IDLE_MS = 500;

/** `job` null = nothing is cut out. `restored` is the picture of a restored draft. */
export function useCutoutPicture(job: CutoutJob | null, restored: CutoutPicture | null) {
  const [picture, setPicture] = useState<CutoutPicture | null>(restored);
  /** Picture the canvas has really loaded; until then its strokes stay drawn over the old one. */
  const [shown, setShown] = useState<CutoutPicture | null>(restored);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [queue] = useState(() =>
    createCutoutQueue({
      make: (recipe, full) => WaStickerBridge.refineCutout(recipe, full),
      onPicture: (next) => {
        setPicture(next);
        setFailure(null);
      },
      onError: (key, e) =>
        setFailure({ key, message: e instanceof Error ? e.message : 'Freistellen hat nicht geklappt.' }),
      idleMs: IDLE_MS,
    })
  );
  const key = job?.key ?? null;

  useEffect(() => {
    if (job) queue.want(job);
    else queue.stop();
    // The key stands for everything in the job.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, queue]);
  useEffect(() => () => queue.stop(), [queue]);

  const current = job ? picture : null;
  const error = failure !== null && failure.key === key ? failure.message : null;
  return {
    picture: current,
    error,
    /** The picture belongs to the current settings and is good enough for the sticker. */
    settled: job === null || error !== null || (current?.key === key && current.full),
    pending: job ? pendingStrokes(job.strokes, shown?.strokes ?? []) : [],
    markShown: (uri: string) => {
      if (picture?.uri === uri) setShown(picture);
    },
    finish: queue.finish,
    /** Nothing is cut out any more: the next cut starts from the untouched photo. */
    clear: () => {
      queue.stop();
      setPicture(null);
      setShown(null);
      setFailure(null);
    },
  };
}
