import { shownBorderKind, tapBorderKind } from '../components/EditorScreen/crop/borderKindMath';
import { describe, expect, it } from '@jest/globals';

describe('tapBorderKind', () => {
  it('turns the outline off when the chosen kind is tapped again', () => {
    expect(tapBorderKind('smooth', 'smooth', 6, 6, 10)).toEqual({ kind: 'smooth', widthPx: 0 });
  });
  it('switches kind and keeps the width', () => {
    expect(tapBorderKind('smooth', 'dot', 6, 6, 10)).toEqual({ kind: 'dot', widthPx: 6 });
  });
  it('brings back the last width when off', () => {
    expect(tapBorderKind(null, 'dot', 0, 6, 10)).toEqual({ kind: 'dot', widthPx: 6 });
  });
  it('uses the default width when there is no last one', () => {
    expect(tapBorderKind(null, 'dash', 0, 0, 10)).toEqual({ kind: 'dash', widthPx: 10 });
  });
});

describe('shownBorderKind', () => {
  it('shows no kind while the outline is off', () => {
    expect(shownBorderKind('smooth', 0)).toBeNull();
    expect(shownBorderKind('dot', 4)).toBe('dot');
  });
});
