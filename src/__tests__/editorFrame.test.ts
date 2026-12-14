/** Verifies the editor layouts at the width and orientation boundaries. */
import { expect, it } from '@jest/globals';
import { editorFrameFor, type EditorFrame } from '../components/EditorScreen/wide/editorFrame';

const windows: [number, number, EditorFrame][] = [
  [411, 914, 'phone'],
  [590, 450, 'phone'],
  [599, 900, 'phone'],
  [600, 900, 'tall'],
  [800, 1280, 'tall'],
  [839, 600, 'tall'],
  [840, 840, 'tall'],
  [840, 839, 'side'],
  [1280, 800, 'side'],
];

it.each(windows)('uses the editor layout for a %i by %i dp window', (width, height, expected) => {
  expect(editorFrameFor(width, height)).toBe(expected);
});
