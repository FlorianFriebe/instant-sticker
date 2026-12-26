/** Whether leaving the editor now would lose something, also after the sticker was saved once. */
import { useState } from 'react';
import type { EditorDraftSettings, EditorSoundDraft } from '../../types';
import { contentKey } from './unsavedLogic';

interface UseUnsavedWorkArgs {
  editorId: string;
  settings: EditorDraftSettings;
  sound: EditorSoundDraft | undefined;
  /** The automatic crop has landed; what is there now is the starting point. */
  ready: boolean;
  /** There is something to lose before the first change (recovered work, a photo only the app has). */
  startsUnsaved: boolean;
}

export function useUnsavedWork({ editorId, settings, sound, ready, startsUnsaved }: UseUnsavedWorkArgs) {
  const key = contentKey(settings, sound);
  const [start, setStart] = useState<string | null>(null);
  /** The content of the last save and how many there were. */
  const [saved, setSaved] = useState<{ key: string; count: number } | null>(null);
  if (ready && start === null) setStart(key);
  const clean = saved?.key ?? start;
  return {
    unsaved: (saved === null && startsUnsaved) || (clean !== null && clean !== key),
    /** The sticker as it is now is in a pack. */
    stored: saved?.key === key,
    /** Saving closes a recovery copy for good, so changes made afterwards get one of their own. */
    draftId: saved ? `${editorId}-${saved.count}` : editorId,
    markSaved: () => setSaved((prev) => ({ key, count: (prev?.count ?? 0) + 1 })),
  };
}
