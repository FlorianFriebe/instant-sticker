import { useState } from 'react';
import { BackLevels, useBackLayer } from '../../navigation';

/**
 * System back inside the editor: first ends text editing, then asks
 * "Bearbeitung verlassen?" when something would be lost (the preview is a Modal and handles
 * back itself).
 */
export function useEditorBack(editingText: boolean, finishEditing: () => void, onLeave: () => void, unsaved: boolean) {
  const [confirmVisible, setConfirmVisible] = useState(false);

  const leave = () => {
    if (unsaved) setConfirmVisible(true);
    else onLeave();
  };

  useBackLayer(true, leave, BackLevels.editor);
  useBackLayer(editingText, finishEditing, BackLevels.editor);

  return {
    confirmVisible,
    /** Home button: leaves, also while a text is being typed. */
    confirm: leave,
    cancel: () => setConfirmVisible(false),
    discard: () => {
      setConfirmVisible(false);
      onLeave();
    },
  };
}
