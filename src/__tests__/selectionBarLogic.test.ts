import { describe, expect, it } from '@jest/globals';
import { selectionBarModel, selectionLabel } from '../components/CreateTab/selectionBarLogic';
import type { MediaKind } from '../types';

const photos = (n: number): MediaKind[] => Array.from({ length: n }, () => 'static');

describe('selectionLabel', () => {
  it('names a single medium by its kind', () => {
    expect(selectionLabel(['static'])).toBe('1 Foto');
    expect(selectionLabel(['video'])).toBe('1 Video');
    expect(selectionLabel(['gif'])).toBe('1 GIF');
  });

  it('counts photos and mixed picks', () => {
    expect(selectionLabel(photos(5))).toBe('5 Fotos');
    expect(selectionLabel(photos(11))).toBe('11 Fotos');
    expect(selectionLabel(['static', 'video'])).toBe('2 Medien');
    expect(selectionLabel(['video', 'video'])).toBe('2 Medien');
    expect(selectionLabel([])).toBe('');
  });
});

describe('selectionBarModel', () => {
  it('one medium: edit, no ⋯', () => {
    const m = selectionBarModel(['video']);
    expect(m).toMatchObject({ primary: 'edit', primaryLabel: 'Bearbeiten', more: null, label: '1 Video' });
  });

  it('2 to 10 photos: animation is the main action, single stickers behind ⋯', () => {
    for (const n of [2, 10]) {
      const m = selectionBarModel(photos(n));
      expect(m).toMatchObject({ primary: 'animation', primaryLabel: 'Animation', more: 'single' });
      expect(m.primaryA11yLabel).toBe(`Animation aus ${n} Fotos erstellen`);
    }
  });

  it('11 photos: single stickers, ⋯ explains the animation limit', () => {
    const m = selectionBarModel(photos(11));
    expect(m).toMatchObject({ primary: 'single', primaryLabel: 'Einzelsticker', more: 'hint', label: '11 Fotos' });
    expect(m.hint).toContain('2–10 Fotos');
  });

  it('mixed or video picks: single stickers, hint mentions videos and GIFs', () => {
    const m = selectionBarModel(['static', 'gif']);
    expect(m).toMatchObject({ primary: 'single', more: 'hint', label: '2 Medien' });
    expect(m.hint).toContain('Videos und GIFs');
  });
});
