/** #314: "Zoom" stays across the crop sub-tabs and keeps its framing when the canvas changes size. */
import { expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useCropHelp } from '../components/EditorScreen/crop/useCropHelp';
import { useViewGlide } from '../components/CropCanvas/useViewGlide';
import { fitViewToCrop, type ViewTransform } from '../components/CropCanvas/cropMath';

jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => true }));

it('keeps Zoom while the crop tab stays open and ends it when the tab is left', async () => {
  const { result, rerender } = await renderHook(({ active }: { active: boolean }) => useCropHelp(active), {
    initialProps: { active: true },
  });
  await act(() => result.current.toggle('zoom'));
  expect(result.current.zoom).toBe(true);
  // Switching Zuschnitt → Drehen → Kontur keeps the crop tab active.
  await rerender({ active: true });
  expect(result.current.zoom).toBe(true);
  await rerender({ active: false });
  expect(result.current.zoom).toBe(false);
  expect(Object.keys(result.current)).not.toContain('preview');
});

it('frames the crop again when the canvas grows while zoomed', async () => {
  jest.useFakeTimers();
  const crop = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };
  const viewTfRef = { current: { zoom: 1, panX: 0, panY: 0 } as ViewTransform };
  const setViewTf = jest.fn();
  const small = { size: { width: 300, height: 300 }, box: { left: 0, top: 0, width: 300, height: 300 } };
  const big = { size: { width: 500, height: 500 }, box: { left: 50, top: 50, width: 400, height: 400 } };
  const { rerender } = await renderHook(
    ({ c }: { c: typeof small }) =>
      useViewGlide({ viewTfRef, setViewTf, crop, baseBox: c.box, containerSize: c.size, fitToCrop: false, zoomToCrop: true }),
    { initialProps: { c: small } }
  );
  const expectView = (want: ViewTransform) => {
    expect(viewTfRef.current.zoom).toBeCloseTo(want.zoom);
    expect(viewTfRef.current.panX).toBeCloseTo(want.panX);
    expect(viewTfRef.current.panY).toBeCloseTo(want.panY);
  };
  await act(() => jest.runOnlyPendingTimers());
  expectView(fitViewToCrop(crop, small.box, small.size, 0.8));
  await rerender({ c: big });
  await act(() => jest.runOnlyPendingTimers());
  expectView(fitViewToCrop(crop, big.box, big.size, 0.8));
  expect(viewTfRef.current.zoom).not.toBeCloseTo(fitViewToCrop(crop, small.box, small.size, 0.8).zoom);
  jest.useRealTimers();
});
