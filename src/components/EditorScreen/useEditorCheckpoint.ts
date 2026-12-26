/** Saves the latest editor state periodically and flushes it as the app goes to the background. */
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { queueEditorDraftOperation } from '../../app/editorDraft';
import { WaStickerBridge } from '../../native/waSticker';
import type { EditorDraft } from '../../types';
import { showInfo } from '../ui/appDialog';

const CHECKPOINT_MS = 450;

export function useEditorCheckpoint(draft: EditorDraft, enabled: boolean) {
  const latest = useRef<EditorDraft | null>(null);
  const warned = useRef(false);
  const saved = useRef<string | null>(null);

  useEffect(() => {
    latest.current = enabled ? draft : null;
  }, [draft, enabled]);

  useEffect(() => {
    if (!enabled || !WaStickerBridge.isAvailable) return;
    let active = true;
    let queued = false;
    let flushRequested = false;
    const save = () => {
      if (!active || !latest.current) return;
      const json = JSON.stringify(latest.current);
      if (queued || saved.current === json) return;
      queued = true;
      void queueEditorDraftOperation(async () => {
        if (!active) return;
        await WaStickerBridge.saveEditorDraft(json);
        saved.current = json;
        warned.current = false;
      }).catch(() => {
        if (active && !warned.current) {
          warned.current = true;
          showInfo('Bearbeitung nicht gespeichert', 'Speichere den Sticker vor dem Schließen der App.');
        }
      }).finally(() => {
        queued = false;
        if (flushRequested) {
          flushRequested = false;
          save();
        }
      });
    };
    const timer = setInterval(save, CHECKPOINT_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') return;
      if (queued) flushRequested = true;
      else save();
    });
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [draft.id, enabled]);
}
