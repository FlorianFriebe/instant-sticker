/**
 * Orders the making of cut-out pictures: one at a time, only the newest wish counts, first a small
 * quick one for the screen and, once the user pauses, the full one for the sticker.
 */
import type { CutoutRecipe } from '../../../types';

export interface CutoutJob {
  /** Stands for everything that changes the picture; the same key = the same picture. */
  key: string;
  recipe: CutoutRecipe;
  /** Strokes in the picture (numbers in the stroke log). */
  strokes: number[];
  /** Already finished picture for this job, nothing to compute. */
  ready: string | null;
}

export interface CutoutPicture {
  key: string;
  uri: string;
  strokes: number[];
  /** In full size, good for the sticker. */
  full: boolean;
}

interface QueueDeps {
  make: (recipe: CutoutRecipe, full: boolean) => Promise<string>;
  onPicture: (picture: CutoutPicture) => void;
  onError: (key: string, error: unknown) => void;
  /** Pause before the full picture is made. */
  idleMs: number;
}

export function createCutoutQueue({ make, onPicture, onError, idleMs }: QueueDeps) {
  let wanted: { job: CutoutJob; full: boolean } | null = null;
  let running = false;
  let epoch = 0;
  let last: CutoutJob | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const clear = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  const run = async () => {
    if (running) return;
    running = true;
    while (wanted) {
      const { job, full } = wanted;
      const at = epoch;
      wanted = null;
      try {
        const uri = job.ready ?? (await make(job.recipe, full));
        // A newer wish or a fresh start makes this picture useless.
        if (at !== epoch || wanted) continue;
        const done = full || job.ready !== null;
        onPicture({ key: job.key, uri, strokes: job.strokes, full: done });
        if (!done) {
          clear();
          timer = setTimeout(finish, idleMs);
        }
      } catch (e) {
        if (at === epoch && !wanted) onError(job.key, e);
      }
    }
    running = false;
  };

  /** Makes the full picture of the last job now. */
  const finish = () => {
    clear();
    if (!last || last.ready !== null) return;
    wanted = { job: last, full: true };
    void run();
  };

  return {
    want: (job: CutoutJob) => {
      clear();
      last = job;
      wanted = { job, full: false };
      void run();
    },
    finish,
    /** Forgets everything; a picture still being made is thrown away. */
    stop: () => {
      clear();
      epoch += 1;
      wanted = null;
      last = null;
    },
  };
}
