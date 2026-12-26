import type * as ReactType from 'react';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CreateTab } from '../../components/CreateTab';
import { GalleryTile } from '../../components/CreateTab/GalleryTile';
import { clearColumnsCache, preloadGalleryColumns } from '../../components/CreateTab/galleryColumnsStore';
import { WaStickerBridge } from '../../native/waSticker';
import { Motion } from '../../theme';
import { ThemeProvider } from '../../ThemeContext';
import type { GalleryMediaItem } from '../../types';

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
      renderScrollComponent: Scroll
        ? (p: Record<string, unknown>) => React.createElement(Scroll as ReactType.ElementType, p)
        : undefined,
    });
  });
  return { FlashList };
});

type GalleryPage = { items: GalleryMediaItem[]; hasMore: boolean };

afterEach(() => {
  clearColumnsCache();
  jest.restoreAllMocks();
});

const mediaItem = (id: string, kind: 'static' | 'video' | 'gif' = 'static'): GalleryMediaItem => ({
  id,
  uri: `content://media/${id}`,
  kind,
  width: 1080,
  height: 1080,
  durationMs: kind === 'video' ? 12000 : 0,
  dateAddedSec: 1700000000,
  isFavorite: false,
  mimeType: kind === 'video' ? 'video/mp4' : kind === 'gif' ? 'image/gif' : 'image/jpeg',
  displayName: `${id}.media`,
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function findHostByType(
  node: unknown,
  type: string
): { type: string; props: Record<string, unknown>; children?: unknown[] } | null {
  if (!node || typeof node !== 'object') return null;
  const el = node as { type?: unknown; props?: Record<string, unknown>; children?: unknown[] };
  if (el.type === type) return el as { type: string; props: Record<string, unknown>; children?: unknown[] };
  if (Array.isArray(el.children)) {
    for (const child of el.children) {
      const hit = findHostByType(child, type);
      if (hit) return hit;
    }
  }
  return null;
}

function createTabProps() {
  return {
    capturedInbox: [],
    watcherRunning: false,
    onSelectMedia: jest.fn(),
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

describe('Gallery startup stability (#374)', () => {
  it('applies a filename search on the whole gallery through the display options', async () => {
    jest.spyOn(WaStickerBridge, 'requestMediaPermissions').mockResolvedValue(true);
    const getPage = jest.spyOn(WaStickerBridge, 'getGalleryMediaPage')
      .mockResolvedValue({ items: [mediaItem('fixture')], hasMore: false });
    await render(
      <GestureHandlerRootView>
        <ThemeProvider><CreateTab {...createTabProps()} /></ThemeProvider>
      </GestureHandlerRootView>
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Filter' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Medien suchen' }));
    await fireEvent.changeText(screen.getByLabelText('Dateiname'), '  fixture  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Anzeigen' }));
    await waitFor(() => expect(getPage.mock.lastCall?.at(-1)).toBe('fixture'));
    expect(screen.getByRole('button', { name: 'Filter (aktiv)' })).toBeTruthy();
  });

  it('waits for persisted columns instead of flashing a 3-column skeleton grid', async () => {
    const colRead = deferred<string | null>();
    const mediaRead = deferred<GalleryPage>();
    jest.spyOn(WaStickerBridge, 'getAppValue').mockReturnValue(colRead.promise);
    jest.spyOn(WaStickerBridge, 'requestMediaPermissions').mockResolvedValue(true);
    jest.spyOn(WaStickerBridge, 'getGalleryMediaPage').mockReturnValue(mediaRead.promise);

    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <CreateTab {...createTabProps()} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );

    // Before the saved column preference resolves, no wrong-sized 3-column skeleton is shown.
    expect(screen.queryByLabelText('Wird geladen')).toBeNull();

    await act(async () => {
      colRead.resolve('6');
      await colRead.promise;
    });

    // Once resolved, the very first skeleton frame uses 6 columns per row.
    const skeleton = screen.getByLabelText('Wird geladen');
    const rows = skeleton.children;
    expect(rows.length).toBeGreaterThanOrEqual(4);
    const firstRow = rows[0] as { children?: unknown[] };
    expect(firstRow.children).toHaveLength(6);
  });

  it('renders the 6-column skeleton synchronously when columns were preloaded at bootstrap', async () => {
    jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue('6');
    jest.spyOn(WaStickerBridge, 'requestMediaPermissions').mockResolvedValue(true);
    jest.spyOn(WaStickerBridge, 'getGalleryMediaPage').mockReturnValue(deferred<GalleryPage>().promise);

    const win = Dimensions.get('window');
    await preloadGalleryColumns(win.width, win.height);

    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <CreateTab {...createTabProps()} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );

    const skeleton = screen.getByLabelText('Wird geladen');
    const firstRow = skeleton.children[0] as { children?: unknown[] };
    expect(firstRow.children).toHaveLength(6);
  });

  it('hides video duration badge until thumbnail source is present and uses native crossfade duration', async () => {
    const video = mediaItem('vid1', 'video');
    const onPress = jest.fn();

    const { rerender } = await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <GalleryTile item={video} source={null} size={64} onPress={onPress} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );

    expect(screen.queryByText('0:12')).toBeNull();

    await rerender(
      <GestureHandlerRootView>
        <ThemeProvider>
          <GalleryTile item={video} source="file:///cache/vid1.jpg" size={64} onPress={onPress} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );

    expect(screen.getByText('0:12')).toBeTruthy();
    const img = findHostByType(screen.getByRole('button'), 'Image');
    expect(img).not.toBeNull();
    expect(img?.props.fadeDuration).toBe(Motion.fadeMs);

    await rerender(
      <GestureHandlerRootView>
        <ThemeProvider>
          <GalleryTile item={video} source="file:///cache/vid1.jpg" size={64} fadeMs={0} onPress={onPress} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    expect(findHostByType(screen.getByRole('button'), 'Image')?.props.fadeDuration).toBe(0);
  });

  it('ignores stale gallery page responses after a fast filter switch', async () => {
    const firstReq = deferred<GalleryPage>();
    const secondReq = deferred<GalleryPage>();
    jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue('4');
    jest.spyOn(WaStickerBridge, 'requestMediaPermissions').mockResolvedValue(true);
    const getPage = jest
      .spyOn(WaStickerBridge, 'getGalleryMediaPage')
      .mockReturnValueOnce(firstReq.promise)
      .mockReturnValueOnce(secondReq.promise);
    jest.spyOn(WaStickerBridge, 'getGalleryThumbnails').mockResolvedValue(['file:///thumb.jpg']);

    const win = Dimensions.get('window');
    await preloadGalleryColumns(win.width, win.height);

    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <CreateTab {...createTabProps()} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );

    // Switch filter while the initial 'all' query is still pending.
    await fireEvent.press(screen.getByText('Videos & GIFs'));
    expect(getPage).toHaveBeenCalledTimes(2);

    // The newer filter resolves first.
    await act(async () => {
      secondReq.resolve({ items: [mediaItem('v_new', 'video')], hasMore: false });
      await secondReq.promise;
    });
    expect(screen.getByText('0:12')).toBeTruthy();

    // The stale 'all' query resolves late and must NOT overwrite the video filter.
    await act(async () => {
      firstReq.resolve({ items: [mediaItem('p_old', 'static')], hasMore: false });
      await firstReq.promise;
    });
    expect(screen.getByText('0:12')).toBeTruthy();
  });
});
