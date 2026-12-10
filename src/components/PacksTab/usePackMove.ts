/** Everything "Auf ein Pack ziehen" needs in the open pack: targets, tray rows, moving and the drag. */
import { useWindowDimensions } from 'react-native';
import { createAppChoice } from '../../app/appChoice';
import { haptic } from '../../motion';
import { Space } from '../../theme';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { TRAY_CELL_W } from './MoveTray';
import { phoneTile } from './packGridMath';
import { moveTargets, trayPages } from './packMoveMath';
import { useMoveStickers } from './useMoveStickers';
import { useStickerDrag } from './useStickerDrag';

const useTrayRows = createAppChoice<'1' | '2' | '3'>('moveTrayRows', ['1', '2', '3'], '1');

interface UsePackMoveArgs {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  stickers: StickerItemInfo[];
  selected: string[];
  /** Grid geometry: tablet fit or the phone columns. */
  fit: { columns: number; tile: number } | null;
  columns: number;
  /** "+ Neu" is the first tile. */
  leading: number;
  enabled: boolean;
  onRefresh: () => Promise<void> | void;
  toast: (message: string) => void;
  onLift: (sticker: StickerItemInfo) => void;
  onDone: () => void;
}

export function usePackMove(a: UsePackMoveArgs) {
  const { width } = useWindowDimensions();
  const [rowsChoice, setRows] = useTrayRows();
  const rows = Number(rowsChoice);
  const columns = a.fit?.columns ?? a.columns;
  const tile = a.fit?.tile ?? phoneTile(width, columns, Space.lg, Space.sm);
  const mover = useMoveStickers({ pack: a.pack, packs: a.packs, onRefresh: a.onRefresh, toast: a.toast, onDone: a.onDone });
  const lifted = a.selected.length || 1;
  const targets = moveTargets(a.packs, a.pack, lifted);
  // Rough page count for the edge paging; the tray computes the exact one from its width.
  const cols = Math.max(1, Math.floor((width - Space.lg * 2 - Space.md * 2) / TRAY_CELL_W) - 1);

  const dropOn = (slot: number, files: string[]) => {
    if (slot === 0) {
      void mover.moveToNew(files);
      return;
    }
    const t = targets[slot - 1];
    if (!t) return;
    if (!t.ok) {
      haptic('threshold');
      a.toast(
        t.pack.animated !== a.pack.animated
          ? 'Animierte und statische Sticker passen nicht in dasselbe Pack.'
          : `„${t.pack.name}“ hat keinen Platz mehr.`
      );
      return;
    }
    void mover.moveTo(files, t.pack);
  };

  const drag = useStickerDrag({
    enabled: a.enabled && !mover.busy,
    stickers: a.stickers,
    columns,
    tile,
    gap: Space.sm,
    leading: a.leading,
    selected: a.selected,
    onLift: a.onLift,
    onDrop: dropOn,
    pages: trayPages(targets.length, cols, rows),
  });

  return {
    drag,
    targets,
    rows,
    setRows: (n: number) => setRows(String(n) as '1' | '2' | '3'),
    /** Tap on a tray slot: moves the selected stickers. */
    pressSlot: (slot: number) => dropOn(slot, a.selected),
  };
}
