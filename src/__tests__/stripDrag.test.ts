import { describe, expect, it } from '@jest/globals';
import { dropIndex, labelOverflows, makeRoomShift } from '../components/EditorScreen/text/stripDrag';
import { moveLayerTo } from '../components/EditorScreen/text/layerOrder';
import type { MemeTextItem } from '../types';

const lefts = [0, 98, 196, 254];
const widths = [92, 92, 52, 92];

describe('Element-Leiste: Ziehen am Griff', () => {
  it('stays in place for small moves', () => {
    expect(dropIndex(lefts, widths, 1, 10)).toBe(1);
    expect(dropIndex(lefts, widths, 1, -10)).toBe(1);
  });
  it('passes a neighbour once its centre is crossed', () => {
    expect(dropIndex(lefts, widths, 0, 100)).toBe(1);
    expect(dropIndex(lefts, widths, 0, 400)).toBe(3);
    expect(dropIndex(lefts, widths, 3, -300)).toBe(0);
  });
  it('makes room between the old and the new place', () => {
    expect(makeRoomShift(1, 0, 2, 92, 6)).toBe(-98);
    expect(makeRoomShift(2, 0, 2, 92, 6)).toBe(-98);
    expect(makeRoomShift(3, 0, 2, 92, 6)).toBe(0);
    expect(makeRoomShift(0, 2, 0, 52, 6)).toBe(58);
    expect(makeRoomShift(2, 2, 0, 52, 6)).toBe(0);
    expect(makeRoomShift(1, -1, 0, 52, 6)).toBe(0);
  });
  it('fades only long labels', () => {
    expect(labelOverflows('JA', 13)).toBe(false);
    expect(labelOverflows('WENN DER KAFFEE LEER IST', 13)).toBe(true);
  });
  it('moves a layer to a place in the drawing order', () => {
    const t = (id: string) => ({ id }) as MemeTextItem;
    const list = [t('a'), t('b'), t('c')];
    expect(moveLayerTo(list, 'a', 2).map((x) => x.id)).toEqual(['b', 'c', 'a']);
    expect(moveLayerTo(list, 'c', 0).map((x) => x.id)).toEqual(['c', 'a', 'b']);
    expect(moveLayerTo(list, 'x', 0)).toBe(list);
    expect(moveLayerTo(list, 'b', 9).map((x) => x.id)).toEqual(['a', 'c', 'b']);
  });
});
