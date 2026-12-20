/** #316: old saved corner fills, opening the window and the "found" chip text. */
import { expect, it } from '@jest/globals';
import {
  CORNER_FILL_OFF, foundLabel, normalizeCornerFill, openedCornerFill,
} from '../components/EditorScreen/crop/cornerFillMath';

it('turns the old Randfarbe into Farbe with the Rand colour and keeps the old transition', () => {
  expect(normalizeCornerFill({ mode: 'edge', transitionPx: 3, color: '#123456', corners: 5 })).toEqual({
    mode: 'color', softnessPx: 3, depthPct: 0, color: '#123456', edgeColor: true, corners: 5, sides: false,
  });
});

it('falls back to off for missing or unknown values and clamps softness and depth', () => {
  expect(normalizeCornerFill(undefined)).toEqual(CORNER_FILL_OFF);
  expect(normalizeCornerFill({ mode: 'weird', softnessPx: 140 }).mode).toBe('off');
  expect(normalizeCornerFill({ mode: 'blur', softnessPx: 140, depthPct: 180 })).toMatchObject({ softnessPx: 100, depthPct: 100 });
  expect(normalizeCornerFill({ mode: 'blur', softnessPx: -3, depthPct: -10 })).toMatchObject({ softnessPx: 0, depthPct: 0 });
});

it('starts as Verlauf on what was found when the window opens', () => {
  expect(openedCornerFill(CORNER_FILL_OFF, 0b0011, false)).toMatchObject({
    mode: 'blur', corners: 3, sides: false, softnessPx: 35, depthPct: 25,
  });
  expect(openedCornerFill(CORNER_FILL_OFF, 0, true)).toMatchObject({ corners: 0, sides: true });
  expect(openedCornerFill(CORNER_FILL_OFF, 0, false).corners).toBe(15);
  const chosen = { ...CORNER_FILL_OFF, mode: 'color' as const };
  expect(openedCornerFill(chosen, 1, false)).toBe(chosen);
});

it('names what was found', () => {
  expect(foundLabel(0b0011, false)).toBe('2 leere Ecken gefunden');
  expect(foundLabel(0b1000, true)).toBe('1 leere Ecke gefunden');
  expect(foundLabel(15, false)).toBe('4 leere Ecken gefunden');
  expect(foundLabel(0, true)).toBe('Leere Ränder gefunden');
  expect(foundLabel(0, false)).toBeNull();
});
