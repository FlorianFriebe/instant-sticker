/** Checks that the microphone always stands on the grid of the "Ton" tab. */
import { expect, it } from '@jest/globals';
import { micRect, surfaceHeight } from '../components/EditorScreen/sound/ownSoundLayout';

const grid = { width: 358, row: 34, gap: 4, rowGap: 10 };

it('is the right half while nothing is recorded yet', () => {
  expect(micRect('tiles', grid)).toEqual({ left: 181, top: 44, width: 177, height: surfaceHeight(grid) });
});

it('is round and in the vertical middle of the surface while recording', () => {
  const r = micRect('recording', grid);
  expect(r.width).toBe(r.height);
  expect(r.top - 44).toBe(44 + surfaceHeight(grid) - (r.top + r.height));
  expect(r.left + r.width).toBe(grid.width - 16);
});

it('takes the first half of the third column once there is a sound', () => {
  const r = micRect('ready', grid);
  const column = (358 - 8) / 3;
  expect(r.left).toBeCloseTo(2 * (column + 4));
  expect(r.width * 2 + 4).toBeCloseTo(column);
});

it('never gets a negative size before the first layout', () => {
  for (const place of ['tiles', 'recording', 'ready'] as const) expect(micRect(place, { ...grid, width: 0 }).left).toBeGreaterThanOrEqual(0);
});
