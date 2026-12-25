/** Checks how the direction buttons and "Endlos" map to the saved playback values. */
import { expect, it } from '@jest/globals';
import { directionOf, playsOnce, toggleEndless, withDirection, type Run } from '../components/EditorScreen/trim/playbackMath';

const loop: Run = { playback: 'loop', reverse: false };

it('sets each direction and reads it back', () => {
  expect(withDirection(loop, 'backward')).toEqual({ playback: 'loop', reverse: true });
  expect(withDirection(loop, 'bounce')).toEqual({ playback: 'bounce', reverse: false });
  for (const d of ['forward', 'backward', 'bounce'] as const) expect(directionOf(withDirection(loop, d))).toBe(d);
});

it('keeps the direction when "Endlos" changes, and the other way round', () => {
  const once = toggleEndless(withDirection(loop, 'bounce'));
  expect(once.playback).toBe('bounceOnce');
  expect(playsOnce(once.playback)).toBe(true);
  expect(withDirection(once, 'backward')).toEqual({ playback: 'once', reverse: true });
  expect(toggleEndless(once).playback).toBe('bounce');
});

it('shows an older sticker that bounces backwards as "Hin & her"', () => {
  expect(directionOf({ playback: 'bounce', reverse: true })).toBe('bounce');
});
