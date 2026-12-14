/** Checks that only a completed sticker drag can commit a move. */
import { expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useStickerDrag } from '../components/PacksTab/useStickerDrag';

jest.mock('react-native-gesture-handler', () => ({ usePanGesture: (config: unknown) => config }));
jest.mock('../motion', () => ({ haptic: jest.fn() }));

it.each([true, false])('clears the tray and respects cancellation (canceled=%s)', async (canceled) => {
  const onDrop = jest.fn();
  const onReorder = jest.fn(async () => {});
  const { result } = await renderHook(() => useStickerDrag({
    enabled: true, columns: 2, tile: 80, gap: 0, leading: 0, selected: [],
    stickers: [{ fileName: 'a', fileUri: 'a', emojis: [], sizeBytes: 1, createdAt: 0, isPlaceholder: false }],
    onLift: jest.fn(), onDrop, onReorder, trayOn: true, pages: 1,
  }));
  result.current.onTrayLayout({
    left: 0, top: 200, pageWidth: 160, cellWidth: 80, cellHeight: 80, cols: 2, rows: 1, scrollX: 0,
  });
  const gesture = result.current.gesture as unknown as {
    onActivate(event: { x: number; y: number; absoluteX: number; absoluteY: number }): void;
    onUpdate(event: { absoluteX: number; absoluteY: number }): void;
    onFinalize(event: { canceled: boolean }): void;
  };
  await act(() => gesture.onActivate({ x: 40, y: 40, absoluteX: 40, absoluteY: 40 }));
  await act(() => gesture.onUpdate({ absoluteX: 120, absoluteY: 240 }));
  expect(result.current.hover).toBe(1);
  await act(() => gesture.onFinalize({ canceled }));
  expect(result.current.hover).toBeNull();
  expect(result.current.drag).toBeNull();
  expect(onReorder).not.toHaveBeenCalled();
  if (canceled) expect(onDrop).not.toHaveBeenCalled();
  else expect(onDrop).toHaveBeenCalledWith(1, ['a']);
});
