import { afterEach, describe, expect, it, jest } from '@jest/globals';
import {
  CELL_PAD,
  GRID_INSET,
  columnsForTile,
  galleryGridFor,
  inboxColumnsFor,
  inboxTileSize,
  parseColumns,
  skeletonRowsFor,
  tileSizeFor,
} from '../components/CreateTab/galleryLayout';
import {
  clearColumnsCache,
  getCachedColumns,
  preloadGalleryColumns,
  setCachedColumns,
} from '../components/CreateTab/galleryColumnsStore';
import { GridLayout, gridTileRadius } from '../theme';
import { WaStickerBridge } from '../native/waSticker';

afterEach(() => {
  clearColumnsCache();
  jest.restoreAllMocks();
});

describe('gallery columns', () => {
  it('lines the tiles up inside equal list cells', () => {
    for (const width of [390, 800, 1280]) {
      for (const columns of [2, 3, 6, 12]) {
        const cell = (width - 2 * GRID_INSET) / columns;
        const tile = tileSizeFor(columns, width);
        expect(cell - 2 * CELL_PAD - tile).toBeGreaterThanOrEqual(0);
        expect(cell - 2 * CELL_PAD - tile).toBeLessThan(1);
      }
    }
    expect(GRID_INSET + CELL_PAD).toBe(GridLayout.edgeInset);
    expect([gridTileRadius(2), gridTileRadius(3), gridTileRadius(4), gridTileRadius(5), gridTileRadius(6)]).toEqual([
      12, 12, 10, 8, 8,
    ]);
  });

  it('reads the saved value within the grid range', () => {
    const phone = galleryGridFor(390, 850);
    expect(parseColumns('5', phone)).toBe(5);
    expect(parseColumns(null, phone)).toBe(3);
    expect(parseColumns('9', phone)).toBe(3);
    const across = galleryGridFor(1280, 800);
    expect(parseColumns('9', across)).toBe(9);
    expect(parseColumns('13', across)).toBe(7);
  });

  it('starts tablets at 7 columns across and 4 upright, with their own saved values', () => {
    const across = galleryGridFor(1280, 800);
    const upright = galleryGridFor(800, 1280);
    expect([across.min, across.max, across.initial]).toEqual([4, 12, 7]);
    expect([upright.min, upright.max, upright.initial]).toEqual([3, 8, 4]);
    expect(new Set([across.key, upright.key, galleryGridFor(390, 850).key]).size).toBe(3);
    // Both start at about the same tile size.
    expect(Math.abs(tileSizeFor(7, 1280) - tileSizeFor(4, 800))).toBeLessThan(20);
  });

  it('keeps the tile size when the tablet turns', () => {
    const tile = tileSizeFor(7, 1280);
    expect(columnsForTile(tile, 800, 3, 8)).toBe(4);
    expect(columnsForTile(tileSizeFor(10, 1280), 800, 3, 8)).toBe(6);
    expect(columnsForTile(10, 800, 3, 8)).toBe(8);
  });

  it('gives the new-captures card more columns in wide windows', () => {
    expect(inboxColumnsFor(390)).toBe(5);
    expect(inboxColumnsFor(1280)).toBe(10);
    const cols = inboxColumnsFor(800);
    expect(inboxTileSize(800, cols) * cols).toBeLessThanOrEqual(800 - 56);
  });

  it('sizes skeleton rows to cover the visible viewport for dense and coarse grids', () => {
    // 6-column phone tiles (~56 dp + 6 dp gap) need ~12 rows to fill ~700 dp, not 5.
    expect(skeletonRowsFor(tileSizeFor(6, 390), 700)).toBe(12);
    expect(skeletonRowsFor(tileSizeFor(3, 390), 700)).toBe(6);
    expect(skeletonRowsFor(tileSizeFor(7, 1280), 600)).toBe(4);
    expect(skeletonRowsFor(0, 700)).toBe(5);
  });

  it('preloads and caches persisted column counts without duplicate reads', async () => {
    const read = jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue('6');
    const [a, b] = await Promise.all([preloadGalleryColumns(390, 850), preloadGalleryColumns(390, 850)]);
    expect(a).toBe(6);
    expect(b).toBe(6);
    expect(read).toHaveBeenCalledTimes(1);
    expect(getCachedColumns('galleryColumns')).toBe(6);
    setCachedColumns('galleryColumns', 4);
    expect(await preloadGalleryColumns(390, 850)).toBe(4);
    expect(read).toHaveBeenCalledTimes(1);
  });
});
