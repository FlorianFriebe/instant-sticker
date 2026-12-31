/** Verifies gallery-to-editor hero rect capture, double-tap guard, parallel enter, rotation fallback, reduced motion, and single discard exit. */
import type * as ReactType from 'react';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { Dimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CreateTab } from '../../components/CreateTab';
import { GalleryCell } from '../../components/CreateTab/GalleryCell';
import { createThumbStore } from '../../components/CreateTab/galleryThumbs';
import { clearColumnsCache, preloadGalleryColumns } from '../../components/CreateTab/galleryColumnsStore';
import { EditorScreen } from '../../components/EditorScreen';
import { EditorHeroCanvas, EditorHeroRoot } from '../../components/EditorScreen/EditorHeroWrap';
import { useEditorHeroTransition } from '../../components/EditorScreen/useEditorHeroTransition';
import * as measureMod from '../../motion/measure';
import type { WindowRect } from '../../motion/measure';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';
import type { GalleryMediaItem, LoadedMedia } from '../../types';

const mockReducedMotion = jest.fn(() => false);
const mockQuickGlideCalls: { to: number; done?: (finished: boolean) => void }[] = [];
const mockSharedValues: { get: () => unknown }[] = [];

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual<Record<string, unknown>>('react-native-reanimated/mock');
  const mockReact = jest.requireActual<typeof ReactType>('react');
  const makeSv = actual.useSharedValue as (mockInit: unknown) => { get: () => unknown; set: (v: unknown) => void };
  return {
    ...actual,
    useReducedMotion: () => mockReducedMotion(),
    useSharedValue: (mockInit: unknown) => {
      const ref = mockReact.useRef<{ get: () => unknown; set: (v: unknown) => void } | null>(null);
      if (!ref.current) {
        ref.current = makeSv(mockInit);
        mockSharedValues.push(ref.current);
      }
      return ref.current;
    },
  };
});

jest.mock('../../motion/glide', () => {
  const actual = jest.requireActual<typeof import('../../motion/glide')>('../../motion/glide');
  return {
    ...actual,
    quickGlide: (to: number, done?: (finished: boolean) => void) => {
      mockQuickGlideCalls.push({ to, done });
      done?.(true);
      return to;
    },
  };
});

jest.mock('@shopify/flash-list', () => {
  const React = jest.requireActual<typeof ReactType>('react');
  const { FlatList } = jest.requireActual<{ FlatList: ReactType.ElementType }>('react-native');
  const FlashList = React.forwardRef(function MockFlashList(
    { renderScrollComponent: Scroll, ...props }: Record<string, unknown>,
    ref: unknown
  ) {
    return React.createElement(FlatList, {
      ...props,
      key: String(props.numColumns ?? 1),
      ref,
      renderScrollComponent: Scroll ? (p: Record<string, unknown>) => React.createElement(Scroll as ReactType.ElementType, p) : undefined,
    });
  });
  return { FlashList };
});

const SAMPLE_ITEM: GalleryMediaItem = {
  id: 'g1', uri: 'content://media/g1', kind: 'static', width: 1080, height: 1080,
  durationMs: 0, dateAddedSec: 1700000000, isFavorite: false, mimeType: 'image/jpeg', displayName: 'g1.jpg',
};
const SAMPLE_MEDIA: LoadedMedia = {
  uri: 'content://media/g1', kind: 'static', width: 1080, height: 1080,
  durationMs: 0, mimeType: 'image/jpeg', displayName: 'g1.jpg',
};
const PICTURE = { mediaWidth: 1080, mediaHeight: 1080, reservedBottom: 0, padTop: 0, padBottom: 0 };
const TILE_ORIGIN: WindowRect = { x: 24, y: 180, width: 92, height: 92 };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function mockMeasure(x: number, y: number, w: number, h: number) {
  return jest
    .spyOn(View.prototype, 'measureInWindow')
    .mockImplementation((cb) => (cb as (lx: number, ly: number, lw: number, lh: number) => void)(x, y, w, h));
}

function createTabProps() {
  return {
    capturedInbox: [],
    watcherRunning: false,
    onToggleWatcher: jest.fn(),
    onOpenSystemPicker: jest.fn(),
    onTextSticker: jest.fn(),
    onClipboardSticker: jest.fn(),
    onCameraSticker: jest.fn(),
    onOpenSettings: jest.fn(),
    onRefreshInbox: jest.fn(async () => {}),
    onRemoveInboxItem: jest.fn(async () => true),
    onClearInbox: jest.fn(),
    onNewPack: jest.fn(),
  };
}

function editorProps(overrides: Partial<ReactType.ComponentProps<typeof EditorScreen>> = {}) {
  return {
    media: SAMPLE_MEDIA,
    editorId: 'ed-1',
    restoredDraft: null,
    // Something to lose, so leaving asks first.
    recovered: true,
    packs: [],
    onBack: jest.fn<() => void>(),
    onSaved: jest.fn(),
    onHome: jest.fn(),
    onRevealPack: jest.fn(async () => null),
    onOpenPack: jest.fn(),
    onPacksUpdated: jest.fn(async () => {}),
    onOpenWhatsApp: jest.fn(),
    onActivatePack: jest.fn(async () => true),
    ...overrides,
  };
}

afterEach(() => {
  mockReducedMotion.mockReturnValue(false);
  mockQuickGlideCalls.length = 0;
  mockSharedValues.length = 0;
  clearColumnsCache();
  jest.restoreAllMocks();
});

describe('Gallery → Editor hero transition (#409)', () => {
  it('measures tile window rect on GalleryCell tap and skips measurement when selecting', async () => {
    const onTap = jest.fn();
    const thumbs = createThumbStore();
    const measureSpy = mockMeasure(18, 220, 88, 88);

    const { rerender } = await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <GalleryCell item={SAMPLE_ITEM} thumbs={thumbs} size={88} pickedNumber={null} onTap={onTap} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    await fireEvent.press(screen.getByRole('button'));
    expect(onTap).toHaveBeenCalledWith(SAMPLE_ITEM, { x: 18, y: 220, width: 88, height: 88 });

    onTap.mockClear();
    measureSpy.mockClear();
    await rerender(
      <GestureHandlerRootView>
        <ThemeProvider>
          <GalleryCell item={SAMPLE_ITEM} thumbs={thumbs} size={88} pickedNumber={null} selecting onTap={onTap} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    await fireEvent.press(screen.getByRole('button'));
    expect(measureSpy).not.toHaveBeenCalled();
    expect(onTap).toHaveBeenCalledWith(SAMPLE_ITEM, null);
  });

  it('guards async openMediaItem against rapid double-taps in CreateTab', async () => {
    const inspectDeferred = deferred<LoadedMedia>();
    const onSelectMedia = jest.fn();
    jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue('4');
    jest.spyOn(WaStickerBridge, 'requestMediaPermissions').mockResolvedValue(true);
    jest.spyOn(WaStickerBridge, 'getGalleryMediaPage').mockResolvedValue({ items: [SAMPLE_ITEM], hasMore: false });
    jest.spyOn(WaStickerBridge, 'getGalleryThumbnails').mockResolvedValue(['file:///thumb.jpg']);
    const inspectSpy = jest.spyOn(WaStickerBridge, 'inspectMedia').mockReturnValue(inspectDeferred.promise);
    mockMeasure(TILE_ORIGIN.x, TILE_ORIGIN.y, TILE_ORIGIN.width, TILE_ORIGIN.height);

    const win = Dimensions.get('window');
    await preloadGalleryColumns(win.width, win.height);
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <CreateTab {...createTabProps()} onSelectMedia={onSelectMedia} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );

    const tile = await screen.findByRole('button', { name: 'Bild' });
    await fireEvent.press(tile);
    await fireEvent.press(tile);
    expect(inspectSpy).toHaveBeenCalledTimes(1);
    expect(onSelectMedia).not.toHaveBeenCalled();

    await act(async () => {
      inspectDeferred.resolve(SAMPLE_MEDIA);
      await inspectDeferred.promise;
    });
    expect(onSelectMedia).toHaveBeenCalledTimes(1);
    expect(onSelectMedia).toHaveBeenCalledWith(SAMPLE_MEDIA, TILE_ORIGIN);
  });

  it('opens EditorScreen with valid origin, runs parallel enter, and invokes onBack once on discard', async () => {
    const onBack = jest.fn<() => void>();
    const relSpy = jest.spyOn(measureMod, 'relativeRect');
    mockMeasure(0, 60, 400, 500);

    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <EditorScreen {...editorProps({ origin: TILE_ORIGIN, onBack })} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    await fireEvent(screen.getByTestId('editor-hero-canvas'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 500 } },
    });

    expect(relSpy).toHaveBeenCalledWith(TILE_ORIGIN, { x: 0, y: 60, width: 400, height: 500 });
    // No layout of the tool sheet in Jest: the flight starts after the safety time.
    await waitFor(() => expect(mockQuickGlideCalls.filter((c) => c.to === 1).length).toBeGreaterThanOrEqual(2));
    expect(screen.getByTestId('editor-root').props.pointerEvents).toBe('auto');

    await fireEvent.press(screen.getByLabelText('Bearbeitung verlassen'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Verlassen' }));
    expect(screen.getByTestId('editor-root').props.pointerEvents).toBe('none');
    await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1));
    expect(mockQuickGlideCalls.some((c) => c.to === 0 && typeof c.done === 'function')).toBe(true);
  });

  it('opens safely when origin is null and discards directly once', async () => {
    const onBack = jest.fn<() => void>();
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <EditorScreen {...editorProps({ origin: null, onBack })} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    expect(screen.getByTestId('editor-root').props.pointerEvents).toBe('auto');
    expect(mockQuickGlideCalls.some((c) => c.to === 1)).toBe(false);

    await fireEvent.press(screen.getByLabelText('Bearbeitung verlassen'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Verlassen' }));
    await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1));
  });

  it('leaves without a question when nothing would be lost', async () => {
    const onBack = jest.fn<() => void>();
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <EditorScreen {...editorProps({ recovered: false, onBack })} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    await fireEvent.press(screen.getByLabelText('Bearbeitung verlassen'));
    await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1));
  });

  it('fades out via opacity instead of flying to stale origin when window rotated/resized', async () => {
    const initialWindow = Dimensions.get('window');
    const initialScreen = Dimensions.get('screen');
    const onBack = jest.fn<() => void>();
    mockMeasure(0, 60, initialWindow.width, 500);

    const { result } = await renderHook(() => useEditorHeroTransition({ origin: TILE_ORIGIN, picture: PICTURE, onBack }));
    const [heroProgress, heroChrome, heroRootOpacity] = mockSharedValues;
    const mockView = {
      measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => cb(0, 60, initialWindow.width, 500),
    } as unknown as measureMod.ViewHandle;
    await act(() => {
      result.current.onCanvasLayout(mockView, initialWindow.width, 500);
    });
    await waitFor(() => expect(heroProgress?.get()).toBe(1));
    expect(heroChrome?.get()).toBe(1);
    expect(heroRootOpacity?.get()).toBe(1);

    try {
      await act(() => {
        Dimensions.set({ window: { ...initialWindow, width: initialWindow.height, height: initialWindow.width }, screen: initialScreen });
      });
      await act(() => {
        result.current.leave();
        result.current.leave();
      });
      await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1));
      expect(heroRootOpacity?.get()).toBe(0);
      expect(heroProgress?.get()).toBe(1);

      await act(() => Dimensions.set({ window: initialWindow, screen: initialScreen }));
      const screenOnBack = jest.fn<() => void>();
      await render(
        <GestureHandlerRootView>
          <ThemeProvider>
            <EditorScreen {...editorProps({ origin: TILE_ORIGIN, onBack: screenOnBack })} />
          </ThemeProvider>
        </GestureHandlerRootView>
      );
      await act(() => {
        Dimensions.set({ window: { ...initialWindow, width: initialWindow.height, height: initialWindow.width }, screen: initialScreen });
      });
      await fireEvent.press(screen.getByLabelText('Bearbeitung verlassen'));
      await fireEvent.press(await screen.findByRole('button', { name: 'Verlassen' }));
      expect(screen.getByTestId('editor-root').props.pointerEvents).toBe('none');
      await waitFor(() => expect(screenOnBack).toHaveBeenCalledTimes(1));
    } finally {
      await act(() => Dimensions.set({ window: initialWindow, screen: initialScreen }));
    }
  });

  it('skips geometry transform under reduced motion and prevents double leave calls', async () => {
    mockReducedMotion.mockReturnValue(true);
    const onBack = jest.fn<() => void>();
    const measureSpy = jest.spyOn(measureMod, 'measureRect');

    const { result } = await renderHook(() => useEditorHeroTransition({ origin: TILE_ORIGIN, picture: PICTURE, onBack }));
    await render(
      <ThemeProvider>
        <EditorHeroRoot hero={result.current} backgroundColor="#000000">
          <EditorHeroCanvas hero={result.current}>
            <View testID="inner-canvas" />
          </EditorHeroCanvas>
        </EditorHeroRoot>
      </ThemeProvider>
    );

    expect(result.current.hasOrigin).toBe(false);
    expect(measureSpy).not.toHaveBeenCalled();
    expect(mockQuickGlideCalls).toHaveLength(0);

    await act(() => {
      result.current.leave();
      result.current.leave();
    });
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('comes back when the editor could not be closed, and can be left again', async () => {
    const onBack = jest.fn<() => Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValue(true);
    const onLeaving = jest.fn();
    const onStayed = jest.fn();
    const { result } = await renderHook(() =>
      useEditorHeroTransition({ origin: null, picture: PICTURE, onBack, onLeaving, onStayed })
    );
    await act(async () => result.current.leave());
    await waitFor(() => expect(onStayed).toHaveBeenCalledTimes(1));
    expect(result.current.leaving).toBe(false);
    await act(async () => result.current.leave());
    await waitFor(() => expect(onBack).toHaveBeenCalledTimes(2));
    expect(onLeaving).toHaveBeenCalledTimes(2);
    expect(onStayed).toHaveBeenCalledTimes(1);
  });
});
