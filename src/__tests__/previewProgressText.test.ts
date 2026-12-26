import { describe, expect, it } from '@jest/globals';
import { previewProgressText } from '../components/PreviewExportModal/useExportProgress';

describe('previewProgressText', () => {
  it('shows frames while cutting out', () => {
    expect(previewProgressText({ fraction: 0.2, phase: 'cutout', done: 3, total: 24 })).toContain('Bild 3 von 24');
  });

  it('falls back to the plain line', () => {
    expect(previewProgressText(null)).toBe('Vorschau wird erstellt …');
    expect(previewProgressText({ fraction: 0, phase: 'read', done: 0, total: 0 })).toBe('Vorschau wird erstellt …');
  });
});
