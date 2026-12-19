import { describe, expect, it } from '@jest/globals';
import { GRID_EDGE_INSET, tileSizeFor, TILE_GAP } from '../components/CreateTab/galleryLayout';
import {
  anchorAt,
  cellRect,
  maxScrollFor,
  mixRect,
  pinchLog,
  pitchFor,
  scrollFor,
  visibleRange,
  zoomStep,
  type GridFrame,
} from '../components/CreateTab/zoomMorph';

const W = 390;
const frame: GridFrame = { gridTop: 100, height: 700, count: 500, tail: 120, width: W, min: 2, max: 6 };
const span = (a: number, b: number) => Math.log(tileSizeFor(b, W) / tileSizeFor(a, W));

describe('zoom geometry', () => {
  it('places tiles like the list does', () => {
    const r = cellRect(4, 3, 50, 100, W);
    expect(r.size).toBe(tileSizeFor(3, W));
    expect(r.x).toBe(GRID_EDGE_INSET + pitchFor(3, W));
    expect(r.y).toBe(100 + pitchFor(3, W) - 50);
    expect(pitchFor(3, W)).toBe(tileSizeFor(3, W) + TILE_GAP);
  });

  it('keeps the photo under the fingers at their height in the next grid', () => {
    const scroll = 100 + pitchFor(3, W) * 10;
    // Middle of the 2nd tile in the row at the top of the view: index 31.
    const anchor = anchorAt(GRID_EDGE_INSET + pitchFor(3, W) * 1.5, pitchFor(3, W) / 2, 3, scroll, frame);
    expect(anchor?.index).toBe(31);
    const s4 = scrollFor(anchor, 4, scroll, frame);
    const r = cellRect(31, 4, s4, frame.gridTop, W);
    expect(Math.abs(r.y + pitchFor(4, W) / 2 - pitchFor(3, W) / 2)).toBeLessThan(1);
  });

  it('keeps the offset when the fingers are on the header, and stays within the list', () => {
    expect(anchorAt(100, 50, 3, 0, frame)).toBeNull();
    expect(scrollFor(null, 2, 30, frame)).toBe(30);
    const small = { ...frame, count: 12 };
    expect(scrollFor(anchorAt(100, 600, 3, 0, small), 6, 0, small)).toBe(maxScrollFor(6, small));
    expect(maxScrollFor(6, small)).toBe(0);
  });

  it('lists the tiles on screen', () => {
    const r = visibleRange(3, 0, frame);
    expect(r.first).toBe(0);
    expect(r.last).toBe(Math.floor((700 - 100) / pitchFor(3, W)) * 3 + 2);
    expect(visibleRange(3, 0, { ...frame, count: 0 }).last).toBeLessThan(0);
  });

  it('mixes two places', () => {
    expect(mixRect({ x: 0, y: 0, size: 10 }, { x: 10, y: 20, size: 30 }, 0.5)).toEqual({ x: 5, y: 10, size: 20 });
  });
});

describe('zoom steps', () => {
  const start = { a: 3, b: 3, base: 0, p: 0 };

  it('heads for fewer columns when the fingers spread, more when they pinch', () => {
    const out = zoomStep(start, span(3, 2) / 2, frame);
    expect(out).toMatchObject({ a: 3, b: 2 });
    expect(out.p).toBeCloseTo(0.5);
    expect(zoomStep(start, span(3, 4) / 4, frame)).toMatchObject({ a: 3, b: 4 });
  });

  it('goes through several grids in one pinch and stops at the last', () => {
    const far = zoomStep(start, span(3, 5) + span(5, 6) / 2, frame);
    expect(far).toMatchObject({ a: 5, b: 6 });
    expect(far.p).toBeCloseTo(0.5);
    expect(zoomStep(start, -10, frame)).toMatchObject({ a: 5, b: 6, p: 1 });
    expect(zoomStep(start, 10, frame)).toMatchObject({ a: 3, b: 2, p: 1 });
  });

  it('uses the wider range of a tablet grid', () => {
    const tablet = { ...frame, width: 1280, min: 4, max: 12 };
    expect(zoomStep({ a: 7, b: 7, base: 0, p: 0 }, -10, tablet)).toMatchObject({ a: 11, b: 12, p: 1 });
    expect(zoomStep({ a: 7, b: 7, base: 0, p: 0 }, 10, tablet)).toMatchObject({ a: 5, b: 4, p: 1 });
  });

  it('turns back with the fingers', () => {
    const there = zoomStep(start, span(3, 4) + span(4, 5) / 2, frame);
    expect(there.a).toBe(4);
    const back = zoomStep(there, span(3, 4) / 2, frame);
    expect(back).toMatchObject({ a: 4, b: 3 });
    expect(back.p).toBeCloseTo(0.5);
  });

  it('ignores a tiny pinch', () => {
    expect(pinchLog(1.02, 0.03)).toBe(0);
    expect(pinchLog(Math.exp(0.1), 0.03)).toBeCloseTo(0.07);
    expect(pinchLog(Math.exp(-0.1), 0.03)).toBeCloseTo(-0.07);
  });
});
