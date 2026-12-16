/** Element menu: pure helpers to move a layer forward/back and to copy it. */
import type { MemeTextItem } from '../../../types';

/** Moves layer `id` one step to the front (+1, drawn later) or to the back (-1). */
export function moveLayer(list: MemeTextItem[], id: string, dir: -1 | 1): MemeTextItem[] {
  const i = list.findIndex((t) => t.id === id);
  return moveLayerTo(list, id, i + dir);
}

/** Drops a layer at its final index while keeping the other layers in order. */
export function moveLayerTo(list: MemeTextItem[], id: string, j: number): MemeTextItem[] {
  const i = list.findIndex((t) => t.id === id);
  if (i < 0 || j < 0 || j >= list.length) return list;
  if (i === j) return list;
  const next = [...list];
  next.splice(j, 0, next.splice(i, 1)[0]!);
  return next;
}

/** How far a copy is moved down-right of its original (fraction of the picture). */
export const COPY_OFFSET = 0.04;

/** A copy of layer `id` with `newId`, just above the original and slightly moved; unchanged if missing. */
export function duplicateLayer(list: MemeTextItem[], id: string, newId: string): MemeTextItem[] {
  const i = list.findIndex((t) => t.id === id);
  const item = list[i];
  if (!item) return list;
  const copy: MemeTextItem = {
    ...item,
    id: newId,
    hidden: false,
    box: { ...item.box, x: item.box.x + COPY_OFFSET, y: item.box.y + COPY_OFFSET },
  };
  return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
}
