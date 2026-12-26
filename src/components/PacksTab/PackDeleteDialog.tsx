/** "Pack löschen?" in the app's own dialog style (system alerts got lost after the pack menu closed). */
import { Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import type { StickerPackInfo } from '../../types';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { packDeleteText } from './trashLabels';

interface PackDeleteDialogProps {
  /** Packs to delete; empty = closed. */
  packs: StickerPackInfo[];
  onConfirm: () => void;
  onCancel: () => void;
}

export function PackDeleteDialog({ packs, onConfirm, onCancel }: PackDeleteDialogProps) {
  const { colors } = useTheme();
  const text = packDeleteText(packs.length > 0 ? packs : [{ name: '', realStickerCount: 0 }]);
  return (
    <ConfirmDialog
      visible={packs.length > 0}
      danger
      icon={<Trash size={30} color={colors.danger} weight="bold" />}
      title={text.title}
      message={text.message}
      confirmLabel={text.confirm}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
