import { useEffect, useRef, useState } from 'react';

/** How long "Rückgängig" stays available before stickers are really deleted. */
export const UNDO_MS = 5000;

export interface PendingDelete {
  packId: string;
  fileNames: string[];
  startedAt: number;
}

/**
 * Deletes stickers with a delay so the user can undo. Stickers in `pending`
 * are hidden right away; the native delete runs after UNDO_MS, when another
 * delete starts, or when the Packs tab goes away.
 */
export function usePendingDelete(
  onDeleteSticker: (packId: string, fileName: string) => Promise<void> | void
) {
  const [pending, setPending] = useState<PendingDelete | null>(null);
  const current = useRef<PendingDelete | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deleteRef = useRef(onDeleteSticker);

  useEffect(() => {
    deleteRef.current = onDeleteSticker;
  }, [onDeleteSticker]);

  const commit = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const p = current.current;
    current.current = null;
    setPending(null);
    if (!p) return;
    for (const fn of p.fileNames) {
      await deleteRef.current(p.packId, fn);
    }
  };

  const schedule = (packId: string, fileNames: string[]) => {
    if (fileNames.length === 0) return;
    void commit();
    const next = { packId, fileNames, startedAt: Date.now() };
    current.current = next;
    setPending(next);
    timer.current = setTimeout(() => void commit(), UNDO_MS);
  };

  const undo = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    current.current = null;
    setPending(null);
  };

  // Leaving the Packs tab finishes a pending delete instead of dropping it.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      const p = current.current;
      if (p) p.fileNames.forEach((fn) => void deleteRef.current(p.packId, fn));
    },
    []
  );

  return { pending, schedule, undo, commit };
}
