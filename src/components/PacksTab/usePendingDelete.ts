import { useEffect, useRef, useState } from 'react';

/** How long "Rückgängig" stays available before stickers are really deleted. */
export const UNDO_MS = 3000;

export interface PendingDelete {
  packId: string;
  fileNames: string[];
  startedAt: number;
}

/**
 * Deletes stickers with a delay so the user can undo. Stickers in `pending`
 * are hidden right away and until they are really gone; the native delete runs after
 * UNDO_MS, when another delete starts, or when the Packs tab goes away.
 */
export function usePendingDelete(
  onDeleteSticker: (packId: string, fileName: string) => Promise<boolean> | boolean
) {
  const [pending, setPending] = useState<PendingDelete | null>(null);
  /** Past "Rückgängig", the native delete is still running. */
  const [running, setRunning] = useState<PendingDelete[]>([]);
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
    setRunning((all) => [...all, p]);
    try {
      for (const fn of p.fileNames) {
        // The error is on screen already; the stickers that are left show again.
        if (!(await deleteRef.current(p.packId, fn))) break;
      }
    } finally {
      setRunning((all) => all.filter((r) => r !== p));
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

  /** Stickers of a pack that must not show: waiting for "Rückgängig" or being deleted. */
  const hidden = (packId: string): string[] =>
    [...running, ...(pending ? [pending] : [])].filter((p) => p.packId === packId).flatMap((p) => p.fileNames);

  return { pending, hidden, schedule, undo, commit };
}
