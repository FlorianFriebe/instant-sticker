/** Re-grabbing a sheet must revoke a previously queued spring completion. */
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { ThemeProvider } from '../../ThemeContext';

type Pan = {
  onActivate: (event: { translationY: number }) => void;
  onUpdate: (event: { translationY: number }) => void;
  onDeactivate: (event: { velocityY: number; canceled: boolean }) => void;
};
let mockPan: Pan;
const mockSpringEnds: ((finished: boolean) => void)[] = [];

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  withSpring: (to: number, _config: unknown, done?: (finished: boolean) => void) => {
    if (done) mockSpringEnds.push(done);
    return to;
  },
}));
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: Pan) => { mockPan = config; return config; },
  useTapGesture: (config: unknown) => config,
  useExclusiveGestures: (...gestures: unknown[]) => gestures,
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));

it('ignores a close callback from before a new grab', async () => {
  mockSpringEnds.length = 0;
  const dismiss = jest.fn();
  await render(<ThemeProvider><BottomSheet onDismiss={dismiss}>{null}</BottomSheet></ThemeProvider>);
  const sheet = screen.root;
  if (!sheet) throw new Error('Sheet root missing');
  await fireEvent(sheet, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } });
  await act(() => {
    mockPan.onActivate({ translationY: 12 });
    mockPan.onUpdate({ translationY: 220 });
    mockPan.onDeactivate({ velocityY: 1000, canceled: false });
  });
  const queued = mockSpringEnds.at(-1)!;
  await act(() => mockPan.onActivate({ translationY: 12 }));
  await act(() => queued(true));
  expect(dismiss).not.toHaveBeenCalled();
  await act(() => {
    mockPan.onDeactivate({ velocityY: 1000, canceled: false });
    mockSpringEnds.at(-1)!(true);
  });
  expect(dismiss).toHaveBeenCalledTimes(1);
});
