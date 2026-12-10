import React from 'react';
import { House } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface DiscardDialogProps {
  visible: boolean;
  /** Leave to the main screen without saving. */
  onDiscard: () => void;
  onCancel: () => void;
  /** Line under the title; defaults to the preview's "to the main screen" text. */
  message?: string;
  /** Title; defaults to "Sticker verwerfen?". */
  title?: string;
  /** Label of the orange button; defaults to "Verwerfen". */
  discardLabel?: string;
}

/** "Sticker verwerfen?" (or the editor's "Bearbeitung verlassen?") before leaving with the home button. */
export const DiscardDialog: React.FC<DiscardDialogProps> = ({
  visible,
  onDiscard,
  onCancel,
  message = 'Du gehst zur Startseite. Der Sticker wird nicht gespeichert.',
  title = 'Sticker verwerfen?',
  discardLabel = 'Verwerfen',
}) => {
  const { colors } = useTheme();
  return (
    <ConfirmDialog
      visible={visible}
      icon={<House size={30} color={colors.accent} />}
      title={title}
      message={message}
      confirmLabel={discardLabel}
      cancelLabel="Weiter bearbeiten"
      onConfirm={onDiscard}
      onCancel={onCancel}
    />
  );
};
