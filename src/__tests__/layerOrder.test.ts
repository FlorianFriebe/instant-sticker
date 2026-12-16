import { describe, expect, it } from '@jest/globals';
import { COPY_OFFSET, duplicateLayer, moveLayer, moveLayerTo } from '../components/EditorScreen/text/layerOrder';
import { nativeMemeText } from '../native/bridge/nativeStyle';
import type { MemeTextItem } from '../types';

const item = (id: string, extra: Partial<MemeTextItem> = {}): MemeTextItem =>
  ({ id, text: id, style: {} as MemeTextItem['style'], box: { x: 0.5, y: 0.5, w: 0.2, h: 0.1 }, ...extra });

describe('layerOrder', () => {
  const list = [item('a'), item('b'), item('c')];

  it('moves a layer one step to the front or back', () => {
    expect(moveLayer(list, 'a', 1).map((t) => t.id)).toEqual(['b', 'a', 'c']);
    expect(moveLayer(list, 'c', -1).map((t) => t.id)).toEqual(['a', 'c', 'b']);
  });

  it('stays put at the ends', () => {
    expect(moveLayer(list, 'c', 1)).toBe(list);
    expect(moveLayer(list, 'a', -1)).toBe(list);
  });

  it('inserts a dragged layer at its destination and preserves the other layers', () => {
    expect(moveLayerTo(list, 'b', 0).map((t) => t.id)).toEqual(['b', 'a', 'c']);
    expect(moveLayerTo(list, 'a', 2).map((t) => t.id)).toEqual(['b', 'c', 'a']);
    expect(moveLayerTo(list, 'b', 1)).toBe(list);
  });

  it('copies a layer just above it, moved and visible', () => {
    const out = duplicateLayer([item('a', { hidden: true }), item('b')], 'a', 'a2');
    expect(out.map((t) => t.id)).toEqual(['a', 'a2', 'b']);
    expect(out[1]!.box.x).toBeCloseTo(0.5 + COPY_OFFSET);
    expect(out[1]!.hidden).toBe(false);
  });
});

describe('element flags for the renderer', () => {
  it('sends opacity only below 1', () => {
    expect(nativeMemeText(item('b', { opacity: 0.5 })).opacity).toBe(0.5);
    expect(nativeMemeText(item('c', { opacity: 1 })).opacity).toBeUndefined();
  });
});
