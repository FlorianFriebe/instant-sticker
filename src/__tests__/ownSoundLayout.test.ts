/** Checks that the microphone and the buttons beside it fit into the "Ton" tab at every width. */
import { expect, it } from '@jest/globals';
import { micRect, sideReach, sideSize, surfaceHeight } from '../components/EditorScreen/sound/ownSoundLayout';

const grid = { width: 358, row: 34, gap: 4, rowGap: 10 };
const tablet = { width: 600, row: 44, gap: 4, rowGap: 10 };

it('is round, in the middle and inside the recorder', () => {
  for (const g of [grid, tablet]) {
    const r = micRect('big', g);
    expect(r.width).toBe(r.height);
    expect(r.left).toBe(g.width - r.left - r.width);
    expect(r.top).toBeGreaterThan(g.row + g.rowGap);
    expect(r.top + r.height).toBeLessThan(g.row + g.rowGap + surfaceHeight(g));
  }
});

it('leaves room between the microphone and both targets, also on a narrow phone', () => {
  for (const g of [grid, tablet, { ...grid, width: 288 }]) {
    const reach = sideReach(g);
    expect(reach - sideSize(g) / 2 - micRect('big', g).width / 2).toBeGreaterThan(0);
    expect(reach + sideSize(g) / 2).toBeLessThanOrEqual(g.width / 2);
  }
});

it('takes the first half of the third column once there is a sound', () => {
  const r = micRect('ready', grid);
  const column = (358 - 8) / 3;
  expect(r.left).toBeCloseTo(2 * (column + 4));
  expect(r.width * 2 + 4).toBeCloseTo(column);
});

it('never gets a negative size before the first layout', () => {
  const none = { ...grid, width: 0 };
  for (const place of ['big', 'ready'] as const) expect(micRect(place, none).left).toBeGreaterThanOrEqual(0);
  expect(sideReach(none)).toBe(0);
});

it('leaves the arrows room beside the microphone', () => {
  for (const g of [grid, tablet, { ...grid, width: 288 }]) {
    expect(sideReach(g) - sideSize(g) / 2 - micRect('big', g).width / 2).toBeGreaterThan(38);
  }
});
