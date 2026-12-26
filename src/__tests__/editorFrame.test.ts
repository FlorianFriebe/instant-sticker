/** Verifies the editor layouts at the width and orientation boundaries. */
import { expect, it } from '@jest/globals';
import { editorFrameFor, toolsStartFolded, type EditorFrame } from '../components/EditorScreen/wide/editorFrame';

const windows: [number, number, EditorFrame][] = [
  [411, 914, 'phone'],
  [590, 450, 'phone'],
  [599, 900, 'phone'],
  [600, 900, 'tall'],
  [800, 1280, 'tall'],
  [839, 700, 'tall'],
  [839, 699, 'phone'],
  [600, 420, 'phone'],
  [840, 420, 'phone'],
  [840, 560, 'side'],
  [840, 840, 'tall'],
  [840, 839, 'side'],
  [1280, 800, 'side'],
];

it.each(windows)('uses the editor layout for a %i by %i dp window', (width, height, expected) => {
  expect(editorFrameFor(width, height)).toBe(expected);
});

it('folds the tools in only where they would cover the picture', () => {
  expect(toolsStartFolded('phone', 420)).toBe(true);
  expect(toolsStartFolded('phone', 640)).toBe(false);
  expect(toolsStartFolded('side', 560)).toBe(false);
});
