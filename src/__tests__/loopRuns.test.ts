/** Checks where the runs of a GIF lie and which of them the handles take in. */
import { expect, it } from '@jest/globals';
import { canTake, chosenRuns, runAt, runsIn, takeRuns } from '../components/EditorScreen/trim/loopRuns';

const runs = runsIn({ startMs: 200, endMs: 1200 }, 3400);

it('lists every whole run', () => {
  expect(runs.map((r) => r.startMs)).toEqual([200, 1200, 2200]);
  expect(runs[2]!.endMs).toBe(3200);
  expect(runsIn({ startMs: 200, endMs: 1200 }, 3190)).toHaveLength(3);
  expect(runsIn({ startMs: 5, endMs: 5 }, 3400)).toEqual([]);
});

it('takes 1, 2 or 3 runs and moves back when too few follow', () => {
  expect(takeRuns(runs, 1, 1)).toEqual({ startMs: 1200, endMs: 2200 });
  expect(takeRuns(runs, 2, 2)).toEqual({ startMs: 1200, endMs: 3200 });
  expect(takeRuns(runs.slice(0, 2), 0, 3)).toBeNull();
});

it('does not offer more than a sticker can hold', () => {
  expect(canTake(runsIn({ startMs: 0, endMs: 6000 }, 20_000), 1)).toBe(true);
  expect(canTake(runsIn({ startMs: 0, endMs: 6000 }, 20_000), 2)).toBe(false);
});

it('recognises the chosen runs, also a few ms off', () => {
  expect(chosenRuns(runs, 203, 2198)).toEqual({ index: 0, count: 2 });
  expect(chosenRuns(runs, 200, 1900)).toBeNull();
});

it('finds the run at a moment', () => {
  expect([0, 1300, 9000].map((ms) => runAt(runs, ms))).toEqual([0, 1, 2]);
  expect(runAt([], 100)).toBe(0);
});
