import { describe, expect, it } from '@jest/globals';
import { canRedo, canUndo, EMPTY_HISTORY, pushHistory, stepHistory } from '../components/EditorScreen/editHistory';

describe('editHistory', () => {
  it('pushes, undoes and redoes', () => {
    let h = pushHistory(EMPTY_HISTORY, 'a');
    expect(canUndo(h)).toBe(false);
    h = pushHistory(h, 'b');
    h = pushHistory(h, 'c');
    expect(canUndo(h)).toBe(true);
    h = stepHistory(h, -1)!;
    expect(h.stack[h.index]).toBe('b');
    expect(canRedo(h)).toBe(true);
    h = stepHistory(h, 1)!;
    expect(h.stack[h.index]).toBe('c');
    expect(stepHistory(h, 1)).toBeNull();
  });

  it('ignores the same state and drops redo steps on a new one', () => {
    let h = pushHistory(pushHistory(EMPTY_HISTORY, 'a'), 'b');
    expect(pushHistory(h, 'b')).toBe(h);
    h = stepHistory(h, -1)!;
    h = pushHistory(h, 'x');
    expect(h.stack).toEqual(['a', 'x']);
    expect(canRedo(h)).toBe(false);
  });

  it('keeps at most max steps', () => {
    let h = EMPTY_HISTORY;
    for (let i = 0; i < 10; i++) h = pushHistory(h, String(i), 4);
    expect(h.stack).toEqual(['6', '7', '8', '9']);
    expect(h.index).toBe(3);
  });
});
