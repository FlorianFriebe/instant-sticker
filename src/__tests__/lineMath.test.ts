import { describe, expect, it } from '@jest/globals';
import {
  eraseLineLayers,
  isLine,
  layerToStroke,
  lineGrabSpots,
  lineScale,
  lineWidthPx,
  strokeToLayer,
  withLegacyLines,
  type LineLayer,
} from '../components/EditorScreen/text/lineMath';
import { LINE_STYLE } from '../components/EditorScreen/text/useMemeTexts';
import type { PaintStroke } from '../types';

const crop = { x: 0, y: 0, width: 1, height: 1 };
const src = { width: 1000, height: 1000 };
const stroke: PaintStroke = { color: '#FF0000', width: 0.02, points: [0.2, 0.5, 0.8, 0.5] };

describe('strokeToLayer', () => {
  it('puts the line into a box around it, padded by half its width', () => {
    const l = strokeToLayer(stroke, crop, src, 'a', LINE_STYLE);
    expect(isLine(l)).toBe(true);
    expect(l.clip).toBe(true);
    expect(l.box.x).toBeCloseTo(0.5);
    expect(l.box.y).toBeCloseTo(0.5);
    expect(l.box.w).toBeCloseTo(0.62);
    // Height grows to the smallest box.
    expect(l.box.h).toBeCloseTo(0.06);
    expect(l.line.points[0]).toBeCloseTo(0.01 / 0.62);
  });

  it('keeps true shape widths constant and legacy strokes scalable', () => {
    const shape = strokeToLayer({ ...stroke, shape: "rect", points: [0.2, 0.2, 0.8, 0.8] }, crop, src, "r", LINE_STYLE);
    expect(shape.line.shape).toBe("rect");
    expect(shape.line.points).toEqual([]);
    const large = { ...shape, box: { ...shape.box, w: shape.box.w * 2, h: shape.box.h * 2 } };
    expect(lineWidthPx(large, 100, 100)).toBeCloseTo(lineWidthPx(shape, 100, 100));
  });

  it('goes back onto the picture unchanged', () => {
    const l = strokeToLayer(stroke, crop, src, 'a', LINE_STYLE);
    const back = layerToStroke(l, crop, src);
    back.points.forEach((v, i) => expect(v).toBeCloseTo(stroke.points[i]!));
    expect(back.width).toBeCloseTo(stroke.width);
  });

  it('works on a cropped part of the picture', () => {
    const c = { x: 0.1, y: 0.2, width: 0.5, height: 0.5 };
    const l = strokeToLayer(stroke, c, src, 'a', LINE_STYLE);
    const back = layerToStroke(l, c, src);
    back.points.forEach((v, i) => expect(v).toBeCloseTo(stroke.points[i]!));
  });
});

describe('transformed lines', () => {
  const base = strokeToLayer(stroke, crop, src, 'a', LINE_STYLE);

  it('turns with its box', () => {
    const turned: LineLayer = { ...base, box: { ...base.box, r: 90 } };
    const p = layerToStroke(turned, crop, src).points;
    expect(p[0]).toBeCloseTo(0.5);
    expect(p[1]).toBeCloseTo(0.2);
    expect(p[3]).toBeCloseTo(0.8);
  });

  it('gets thicker when the box grows', () => {
    const big: LineLayer = { ...base, box: { ...base.box, w: base.box.w * 2, h: base.box.h * 2 } };
    expect(lineScale(big)).toBeCloseTo(2);
    expect(lineWidthPx(big, 100, 100)).toBeCloseTo(4);
  });

  it('mirrors its points', () => {
    const flipped: LineLayer = { ...base, flipX: true };
    const p = layerToStroke(flipped, crop, src).points;
    expect(p[0]).toBeCloseTo(0.8);
  });
});

describe('lineGrabSpots', () => {
  it('spreads spots along the line', () => {
    const l = strokeToLayer(stroke, crop, src, 'a', LINE_STYLE);
    const spots = lineGrabSpots(l, 620, 60, 50);
    expect(spots[0]!.x).toBeCloseTo(10);
    expect(spots[spots.length - 1]!.x).toBeCloseTo(610);
    expect(spots.length).toBeGreaterThan(10);
    expect(lineGrabSpots(l, 620, 60, 1, 20)).toHaveLength(20);
  });
});

describe('eraseLineLayers', () => {
  const l = strokeToLayer(stroke, crop, src, 'a', LINE_STYLE);
  let n = 0;
  const id = () => `n${++n}`;

  it('keeps the list when the eraser misses', () => {
    const list = [l];
    const miss: PaintStroke = { color: '#000', width: 0.02, points: [0.5, 0.9, 0.6, 0.9] };
    expect(eraseLineLayers(list, miss, 1, 'stroke', crop, src, id)).toBe(list);
  });

  it('removes a hit line in "Ganze Linie" mode', () => {
    const hit: PaintStroke = { color: '#000', width: 0.05, points: [0.5, 0.4, 0.5, 0.6] };
    expect(eraseLineLayers([l], hit, 1, 'stroke', crop, src, id)).toEqual([]);
  });

  it('cuts a line into new layers in its place', () => {
    const hit: PaintStroke = { color: '#000', width: 0.05, points: [0.5, 0.4, 0.5, 0.6] };
    const text = { ...l, id: 't', line: undefined, text: 'Hi' };
    const out = eraseLineLayers([l, text], hit, 1, 'area', crop, src, id);
    expect(out.length).toBe(3);
    expect(out[2]).toBe(text);
    expect(out.slice(0, 2).every(isLine)).toBe(true);
  });
});

describe('withLegacyLines', () => {
  it('puts old drafts lines under the texts', () => {
    const out = withLegacyLines([{ ...l0(), id: 't1' }], [stroke], crop, src, LINE_STYLE)!;
    expect(out.map((t) => t.id)).toEqual(['l0', 't1']);
    expect(withLegacyLines(undefined, [], crop, src, LINE_STYLE)).toBeUndefined();
  });
});

function l0() {
  const { line: _line, ...rest } = strokeToLayer(stroke, crop, src, 'x', LINE_STYLE);
  return { ...rest, text: 'Hi' };
}
