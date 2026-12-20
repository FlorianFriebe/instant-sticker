/** Reports the gallery selection upward as one `SelectionBarState`, so the bottom nav can show it instead of a second bar. */
import { useEffect, useMemo, useRef } from 'react';
import type { MediaKind } from '../../types';
import { selectionBarModel, type SelectionBarHandlers, type SelectionBarState } from './selectionBarLogic';

interface SelectionBarReportInput {
  /** Kinds of the picked media in tap order. */
  kinds: MediaKind[];
  busy: boolean;
  onCancel: () => void;
  onSingle: () => void;
  onAnimation: () => void;
  /** Receives the state, or null when nothing is picked. */
  report?: (state: SelectionBarState | null) => void;
}

/**
 * Pushes the selection to `report` whenever its kinds or busy flag change. The handlers are one
 * stable object that always calls the latest closures, so the report never re-fires for them.
 */
export function useSelectionBarReport({ kinds, busy, onCancel, onSingle, onAnimation, report }: SelectionBarReportInput) {
  const latest = useRef({ onCancel, onSingle, onAnimation });
  useEffect(() => {
    latest.current = { onCancel, onSingle, onAnimation };
  });
  const handlers = useMemo<SelectionBarHandlers>(
    () => ({
      onCancel: () => latest.current.onCancel(),
      onSingle: () => latest.current.onSingle(),
      onAnimation: () => latest.current.onAnimation(),
    }),
    []
  );
  const kindsKey = kinds.join('|');
  useEffect(() => {
    if (!report) return;
    report(kindsKey === '' ? null : { model: selectionBarModel(kindsKey.split('|') as MediaKind[]), busy, handlers });
  }, [kindsKey, busy, handlers, report]);
  // Leaving the tab (editor opens, screen unmounts) must not leave a bar behind.
  useEffect(() => () => report?.(null), [report]);
}
