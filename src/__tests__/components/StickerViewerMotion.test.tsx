/** A cancelled vertical viewer gesture must never dismiss the sticker. */
import { expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { StickerViewer } from '../../components/PacksTab/StickerViewer';
import { ThemeProvider } from '../../ThemeContext';

type Pan = {
  onActivate?: (event: { translationY: number }) => void;
  onUpdate: (event: { translationY: number }) => void;
  onDeactivate: (event: { velocityY: number; canceled: boolean }) => void;
};
let mockPan: Pan;

jest.mock('react-native-reanimated', () => jest.requireActual<object>('react-native-reanimated/mock'));
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: Pan) => { mockPan = config; return config; },
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
  GestureHandlerRootView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../components/PacksTab/DraggableSticker', () => ({ DraggableSticker: () => null }));
jest.mock('../../components/PacksTab/StickerActionBar', () => ({ StickerActionBar: () => null }));

it.each([true, false])('only a completed fling dismisses the viewer (canceled=%s)', async (canceled) => {
  const close = jest.fn();
  const noop = jest.fn();
  await render(
    <ThemeProvider>
      <StickerViewer fileName="a" stickers={[{
        fileName: 'a', fileUri: 'file:///a.webp', emojis: [], sizeBytes: 1, createdAt: 0, isPlaceholder: false,
      }]} onClose={close} onShare={noop} onCopy={noop} onEdit={noop}
      onEditTags={noop} onMakeTrayIcon={noop} onDelete={noop} />
    </ThemeProvider>,
  );
  await act(() => {
    mockPan.onActivate?.({ translationY: 12 });
    mockPan.onUpdate({ translationY: 160 });
    mockPan.onDeactivate({ velocityY: 1000, canceled });
  });
  expect(close).toHaveBeenCalledTimes(canceled ? 0 : 1);
});
