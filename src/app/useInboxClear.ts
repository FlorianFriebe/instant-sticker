/** "Leeren" of the new captures with "Rückgängig": they hide at once and are removed a moment later. */
import { useEffect, useRef, useState } from 'react';
import { UNDO_MS } from '../components/PacksTab/usePendingDelete';
import { showError } from '../components/ui/appDialog';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia } from '../types';

export interface InboxClear {
  uris: string[];
  startedAt: number;
}

/** Removes these captures; ones caught since "Leeren" stay. */
async function removeCaptures(uris: string[]): Promise<void> {
  const now = await WaStickerBridge.getCapturedInbox();
  if (now.every((item) => uris.includes(item.uri))) {
    await WaStickerBridge.clearCapturedInbox();
    return;
  }
  for (const uri of uris) await WaStickerBridge.removeCapturedItem(uri);
}

/** [reload] fetches the inbox again; hidden captures show again when removing them failed. */
export function useInboxClear(reload: () => Promise<void>) {
  const [pending, setPending] = useState<InboxClear | null>(null);
  /** Past "Rückgängig", still being removed. */
  const [removing, setRemoving] = useState<InboxClear[]>([]);
  const current = useRef<InboxClear | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const drop = () => {
    stopTimer();
    current.current = null;
    setPending(null);
  };

  const commit = async () => {
    const job = current.current;
    drop();
    if (!job) return;
    setRemoving((all) => [...all, job]);
    try {
      await removeCaptures(job.uris);
    } catch (e) {
      showError('Aufnahmen nicht geleert', e);
    }
    await reload();
    setRemoving((all) => all.filter((r) => r !== job));
  };

  const clear = (items: LoadedMedia[]) => {
    if (items.length === 0) return;
    void commit();
    const next = { uris: items.map((item) => item.uri), startedAt: Date.now() };
    current.current = next;
    setPending(next);
    timer.current = setTimeout(() => void commit(), UNDO_MS);
  };

  // Nothing is lost when the app closes before the time is up: the captures are simply still there.
  useEffect(() => stopTimer, []);

  /** The captures that show; the same list when none is hidden, so the tab does not redraw. */
  const visible = (inbox: LoadedMedia[]): LoadedMedia[] => {
    const hidden = [...removing, ...(pending ? [pending] : [])].flatMap((job) => job.uris);
    return hidden.length === 0 ? inbox : inbox.filter((item) => !hidden.includes(item.uri));
  };

  return { pending, clear, undo: drop, commit, visible };
}
