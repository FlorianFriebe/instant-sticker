/** Covers the preview constraints in full-size and very short windows. */
import { expect, it } from '@jest/globals';
import { previewStageSize } from '../components/PreviewExportModal/previewStageMath';
import { Space } from '../theme';

it('keeps the normal limit and fits narrow windows', () => {
  expect(previewStageSize(900, 600)).toBe(420);
  expect(previewStageSize(280, 600)).toBe(280 - 2 * Space.lg);
});

it('shrinks in short windows rather than covering the controls', () => {
  expect(previewStageSize(411, 100)).toBe(100 - Space.lg);
  expect(previewStageSize(411, 0)).toBe(0);
});
