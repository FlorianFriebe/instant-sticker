/** Covers the preview constraints in full-size and very short windows. */
import { expect, it } from '@jest/globals';
import { previewStageLayout } from '../components/PreviewExportModal/previewStageMath';
import { Space } from '../theme';

it('keeps the normal limit and fits narrow windows', () => {
  expect(previewStageLayout(900, 600)).toEqual({ size: 420, showPills: true });
  expect(previewStageLayout(280, 600).size).toBe(280 - 2 * Space.lg);
});

it('shrinks below the old minimum rather than covering header or controls', () => {
  expect(previewStageLayout(411, 100)).toEqual({ size: 100 - Space.lg, showPills: false });
  expect(previewStageLayout(411, 0).size).toBe(0);
});
