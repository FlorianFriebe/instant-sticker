/** Moving stickers in the open pack: dragging to a new place, and "Auf ein Pack ziehen" (targets, tray rows, the drag). */
import { useWindowDimensions } from 'react-native';
import { type NoticeKind } from '../../app/noticeTime';
import { createAppChoice } from '../../app/appChoice';
import { WaStickerBridge } from '../../native/waSticker';
import { haptic } from '../../motion';
import { GridLayout, Space } from '../../theme';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { showError } from '../ui/appDialog';
import { WIDE_WINDOW } from '../CreateTab/galleryLayout';
import { phoneTile } from './packGridMath';
import { moveTargets, trayMetrics, trayPages } from './packMoveMath';
import { moveTo } from './reorderMath';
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
  /** "Sortieren" is open: the tray shows and takes drops. */
  trayOn: boolean;
  onRefresh: () => Promise<void> | void;
  toast: (message: string, kind?: NoticeKind) => void;
  onLift: (sticker: StickerItemInfo) => void;
  onDone: () => void;
  onMeasureOrigin?: () => void;
}

export function usePackMove(a: UsePackMoveArgs) {
  const { width } = useWindowDimensions();
  const [rowsChoice, setRows] = useTrayRows();
  const rows = Number(rowsChoice);
  const columns = a.fit?.columns ?? a.columns;
  const tile = a.fit?.tile ?? phoneTile(width, columns, GridLayout.edgeInset, GridLayout.gap);
  const mover = useMoveStickers({ pack: a.pack, packs: a.packs, onRefresh: a.onRefresh, toast: a.toast, onDone: a.onDone });
  const lifted = a.selected.length || 1;
  const targets = moveTargets(a.packs, a.pack, lifted);
  // Rough page count for the edge paging; the tray computes the exact one from its width.
  const cellW = trayMetrics(width >= WIDE_WINDOW).cellWidth;
  const cols = Math.max(1, Math.floor((width - Space.lg * 2 - Space.md * 2) / cellW) - 1);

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
          : `„${t.pack.name}“ hat keinen Platz mehr.`,
        'long'
      );
      return;
    }
    void mover.moveTo(files, t.pack);
  };

  /** Saves the order the drag ended with; the grid keeps showing it until the reload. */
  const reorder = async (order: string[]) => {
    try {
      await WaStickerBridge.reorderStickers(a.pack.identifier, order);
      await a.onRefresh();
    } catch (e) {
      // The grid falls back to the old order.
      showError('Reihenfolge nicht gespeichert', e);
    }
  };

  /** One place forwards or back without dragging (TalkBack). */
  const moveBy = (fileName: string, by: -1 | 1) => {
    const order = a.stickers.map((s) => s.fileName);
    const at = order.indexOf(fileName);
    if (mover.busy || at < 0 || at + by < 0 || at + by >= order.length) return;
    void reorder(moveTo(order, [fileName], at + by));
  };

  const drag = useStickerDrag({
    enabled: a.enabled && !mover.busy,
    stickers: a.stickers,
    columns,
    tile,
    gap: GridLayout.gap,
    leading: a.leading,
    selected: a.selected,
    onLift: a.onLift,
    onDrop: dropOn,
    onReorder: reorder,
    trayOn: a.trayOn,
    pages: trayPages(targets.length, cols, rows),
    onMeasureOrigin: a.onMeasureOrigin,
  });

  return {
    drag,
    moveBy,
    tile,
    targets,
    rows,
    setRows: (n: number) => setRows(String(n) as '1' | '2' | '3'),
    /** Tap on a tray slot: moves the selected stickers. */
    pressSlot: (slot: number) => dropOn(slot, a.selected),
  };
}
