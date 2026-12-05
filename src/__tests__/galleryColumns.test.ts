import { describe, expect, it } from '@jest/globals';
import { Dimensions } from 'react-native';
import { parseColumns, tileSizeFor, CELL_PAD, GRID_INSET } from '../components/CreateTab/galleryLayout';

describe('gallery columns', () => {
  it('lines the tiles up inside equal list cells', () => {
    const width = Dimensions.get('window').width;
    for (const columns of [2, 3, 6]) {
      const cell = (width - 2 * GRID_INSET) / columns;
      const tile = tileSizeFor(columns);
      expect(cell - 2 * CELL_PAD - tile).toBeGreaterThanOrEqual(0);
      expect(cell - 2 * CELL_PAD - tile).toBeLessThan(1);
      expect(GRID_INSET + CELL_PAD).toBe(16);
    }
  });

  it('reads the saved value', () => {
    expect(parseColumns('5')).toBe(5);
    expect(parseColumns(null)).toBe(3);
    expect(parseColumns('9')).toBe(3);
  });
});
