/** A canceled ruler gesture settles the current value without flinging further. */
import { expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { ScrubRuler } from '../../components/ui/ScrubRuler';
import { ThemeProvider } from '../../ThemeContext';

type Pan = {
  onActivate: (e: { translationX: number }) => void;
  onUpdate: (e: { translationX: number }) => void;
  onDeactivate: (e: { velocityX: number; canceled: boolean }) => void;
};
let mockPan: Pan;
const mockDecay = jest.fn();

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  withDecay: (config: unknown) => { mockDecay(config); return 0; },
}));
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: Pan) => { mockPan = config; return config; },
  useTapGesture: (config: unknown) => config,
  useCompetingGestures: (...gestures: unknown[]) => gestures,
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));

it.each([true, false])('only a completed fling coasts (canceled=%s)', async (canceled) => {
  mockDecay.mockClear();
  await render(<ThemeProvider><ScrubRuler value={5} min={0} max={10}
    step={1} stops={[]} onChange={jest.fn()} format={String} accessibilityLabel="Winkel" /></ThemeProvider>);
  await act(() => {
    mockPan.onActivate({ translationX: -6 });
    mockPan.onUpdate({ translationX: -18 });
    mockPan.onDeactivate({ velocityX: -1200, canceled });
  });
  expect(mockDecay).toHaveBeenCalledTimes(canceled ? 0 : 1);
});
