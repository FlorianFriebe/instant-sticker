import { useState } from 'react';
import { BackLevels, useBackLayer } from '../../navigation';

/**
 * System back inside the editor: first ends text editing, then asks
 * "Bearbeitung verlassen?" before leaving (the preview is a Modal and handles
 * back itself).
 */
export function useEditorBack(editingText: boolean, finishEditing: () => void, onLeave: () => void) {
  const [confirmVisible, setConfirmVisible] = useState(false);

  useBackLayer(true, () => setConfirmVisible(true), BackLevels.editor);
  useBackLayer(editingText, finishEditing, BackLevels.editor);

  return {
    confirmVisible,
    /** Home button: always ask "Bearbeitung verlassen?" right away. */
    confirm: () => setConfirmVisible(true),
    cancel: () => setConfirmVisible(false),
    discard: () => {
      setConfirmVisible(false);
      onLeave();
    },
  };
}
