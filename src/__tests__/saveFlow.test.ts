/** Save flow (#426): places on all screens, pack filter, where the sticker goes. */
import { describe, expect, it } from '@jest/globals';
import { filterPacks } from '../components/PreviewExportModal/packFilter';
import { packMosaic, PILL_HEIGHT, replaceGrid, saveFlowLayout } from '../components/PreviewExportModal/saveFlowLayout';
import { saveTarget } from '../components/PreviewExportModal/targetPack';
import type { StickerPackInfo } from '../types';

const area = { width: 390, height: 795, insetTop: 0, insetBottom: 0, fontScale: 1 };

describe('saveFlowLayout', () => {
  it('matches the design on the design phone', () => {
    const l = saveFlowLayout(area);
    expect(l.tall.height).toBe(448);
    expect(l.low.height).toBe(240);
    expect(l.tall.sticker.size).toBe(210);
    expect(Math.abs(l.tall.sticker.y - 72)).toBeLessThanOrEqual(2);
    expect(l.low.sticker.size).toBe(270);
    expect(Math.abs(l.low.sticker.y - 122)).toBeLessThanOrEqual(2);
    expect(Math.abs(l.low.pillTop - 436)).toBeLessThanOrEqual(2);
    expect(packMosaic(l.tall.content, 1)).toBe(146);
  });

  it.each([
    ['small phone', { width: 360, height: 592, insetTop: 24, insetBottom: 48 }],
    ['large font', { width: 360, height: 740, insetTop: 24, insetBottom: 48, fontScale: 1.3 }],
    ['tall phone', { width: 412, height: 915, insetTop: 32, insetBottom: 24 }],
    ['tablet', { width: 800, height: 1280, insetTop: 24, insetBottom: 48 }],
    ['tablet across', { width: 1280, height: 752, insetTop: 24, insetBottom: 0 }],
    ['split screen', { width: 412, height: 420 }],
  ])('keeps header, sticker, pill and card apart: %s', (_name, over) => {
    const l = saveFlowLayout({ ...area, ...over });
    for (const step of [l.tall, l.low]) {
      expect(step.sticker.y).toBeGreaterThanOrEqual(l.header);
      expect(step.sticker.y + step.sticker.size).toBeLessThanOrEqual(step.top);
      expect(step.sticker.x).toBeGreaterThanOrEqual(0);
    }
    expect(l.low.pillTop + PILL_HEIGHT).toBeLessThanOrEqual(l.low.top);
  });

  it('keeps the sticker recognisable on small phones', () => {
    const l = saveFlowLayout({ ...area, width: 360, height: 592 });
    expect(l.tall.sticker.size).toBeGreaterThanOrEqual(110);
  });

  it('shrinks the pack pictures in short windows', () => {
    const l = saveFlowLayout({ ...area, height: 420 });
    expect(packMosaic(l.tall.content, 1)).toBeLessThan(146);
  });
});

describe('replaceGrid', () => {
  it('shows a full pack in six columns on phones', () => {
    expect(replaceGrid(358, 308, 30)).toEqual({ columns: 6, tile: 54, gap: 6 });
  });

  it('takes more columns until all rows fit', () => {
    const g = replaceGrid(528, 308, 30);
    const rows = Math.ceil(30 / g.columns);
    expect(g.columns).toBeGreaterThan(6);
    expect(rows * g.tile + (rows - 1) * g.gap).toBeLessThanOrEqual(308);
  });
});

const pack = (name: string, count: number, usedAt = 0, animated = true) =>
  ({
    identifier: `id-${name}`,
    name,
    animated,
    realStickerCount: count,
    stickers: [{ fileName: `${name}.webp`, createdAt: usedAt, isPlaceholder: false }],
  }) as StickerPackInfo;
const names = (packs: StickerPackInfo[]) => packs.map((p) => p.name);

describe('filterPacks', () => {
  const packs = [pack('GIFs', 30, 9), pack('Reaktionen', 12, 1), pack('GIFs 2', 6, 5)];
  const base = { query: '', suggestedId: 'id-GIFs 2', ownPackId: null };

  it('"Mit Platz" leaves full packs out and starts with the suggested one', () => {
    expect(names(filterPacks(packs, { ...base, filter: 'room' }))).toEqual(['GIFs 2', 'Reaktionen']);
  });
  it('keeps the full pack a sticker is edited in', () => {
    const own = { ...base, filter: 'room' as const, ownPackId: 'id-GIFs', suggestedId: null };
    expect(names(filterPacks(packs, own))).toContain('GIFs');
  });
  it('"Zuletzt" sorts by use, "Alle" keeps the stored order', () => {
    expect(names(filterPacks(packs, { ...base, filter: 'recent' }))).toEqual(['GIFs', 'GIFs 2', 'Reaktionen']);
    expect(names(filterPacks(packs, { ...base, filter: 'all' }))).toEqual(names(packs));
  });
  it('searches all packs by name', () => {
    expect(names(filterPacks(packs, { ...base, filter: 'room', query: ' gif' }))).toEqual(['GIFs', 'GIFs 2']);
  });
});

describe('saveTarget', () => {
  const opts = { animated: true, pickedId: null, ownPackId: null };
  const full = pack('GIFs', 30, 9);
  const next = pack('GIFs 2', 6);

  it('goes on in the pack with room when a full one is tapped', () => {
    const t = saveTarget([full, next], { ...opts, pickedId: 'id-GIFs' });
    expect([t.pack?.name, t.fullPack?.name]).toEqual(['GIFs 2', 'GIFs']);
  });
  it('makes a follow-up pack when none has room', () => {
    expect(saveTarget([full], opts)).toEqual({ pack: null, name: 'GIFs 2', fullPack: full });
  });
  it('names the very first pack like the app does', () => {
    expect(saveTarget([], opts)).toEqual({ pack: null, name: 'Schnell-GIFs', fullPack: null });
  });
  it('puts an edited sticker back into its own full pack', () => {
    const t = saveTarget([full, next], { ...opts, preferredId: 'id-GIFs', ownPackId: 'id-GIFs' });
    expect([t.pack?.name, t.fullPack]).toEqual(['GIFs', null]);
  });
});
