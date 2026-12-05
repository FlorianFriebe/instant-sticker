import { describe, expect, it } from '@jest/globals';
import { tallestSheet } from '../components/EditorScreen/sheetMath';

describe('tallestSheet', () => {
  it('only grows', () => {
    expect(tallestSheet(300, 350, 900)).toBe(350);
    expect(tallestSheet(350, 300, 900)).toBe(350);
  });
  it('ignores unreadable values', () => {
    expect(tallestSheet(300, Number('x'), 900)).toBe(300);
    expect(tallestSheet(300, 0, 900)).toBe(300);
  });
  it('is capped at a share of the screen', () => {
    expect(tallestSheet(0, 800, 1000)).toBe(600);
  });
});
