import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PacksTab } from '../../components/PacksTab';
import { StickerViewer } from '../../components/PacksTab/StickerViewer';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';
import type { StickerPackInfo } from '../../types';

function pack(id: string, name: string, stickers: number): StickerPackInfo {
  return {
    identifier: id,
    name,
    animated: false,
    imageDataVersion: '1',
    addedToWhatsApp: false,
    realStickerCount: stickers,
    totalStickerCount: Math.max(3, stickers),
    stickers: Array.from({ length: stickers }, (_, i) => ({
      fileName: `${id}_${i}.webp`,
      fileUri: `file:///packs/${id}/${i}.webp`,
      emojis: ['😂'],
      isPlaceholder: false,
      sizeBytes: 40_000,
      createdAt: 1_700_000_000_000 + i,
    })),
  };
}

type AnyFn = (...args: unknown[]) => void;
type ChangeFn = (...args: unknown[]) => boolean;

async function renderTab(
  packs: StickerPackInfo[],
  onCreatePack = jest.fn<ChangeFn>(() => true),
  createPackRequest: number | null = null
) {
  const noop = jest.fn<AnyFn>();
  const change = jest.fn<ChangeFn>(() => true);
  return await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <PacksTab
          packs={packs}
          onRefresh={noop}
          onCreatePack={onCreatePack}
          onRenamePack={change}
          onDeletePack={change}
          onDeleteSticker={change}
          onSetPackTrayIcon={change}
          onActivatePack={noop}
          onNewSticker={noop}
          onStartSticker={noop}
          onAdjustSticker={noop}
          stickerSources={[]}
          onOpenSettings={noop}
          createPackRequest={createPackRequest}
        />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

describe('Packs tab', () => {
  it('rebuilds the pager at the swiped sticker when the window narrows', async () => {
    const window = Dimensions.get('window');
    const display = Dimensions.get('screen');
    const { stickers } = pack('a', 'Katzen', 4);
    const noop = jest.fn<AnyFn>();
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <StickerViewer
            stickers={stickers}
            fileName="a_0.webp"
            onClose={noop}
            onShare={noop}
            onCopy={noop}
            onEdit={noop}
            onEditTags={noop}
            onMakeTrayIcon={noop}
            onDelete={noop}
          />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    const pager = screen.getByTestId('sticker-pager');
    await fireEvent(pager, 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: 2 * window.width, y: 0 } },
    });
    expect(screen.getByText('3 / 4')).toBeTruthy();
    try {
      await act(() => {
        Dimensions.set({ window: { ...window, width: window.width / 2 }, screen: display });
      });
      expect(screen.getByText('3 / 4')).toBeTruthy();
      expect(screen.getByTestId('sticker-pager')).not.toBe(pager);
    } finally {
      await act(() => { Dimensions.set({ window, screen: display }); });
    }
  });

  it('marks only stickers with native-validated sound and offers playback in the viewer', async () => {
    const withSound = pack('a', 'Katzen', 2);
    withSound.stickers = withSound.stickers.map((sticker, index) => ({ ...sticker, hasSound: index === 0 }));
    const sound = jest.spyOn(WaStickerBridge, 'stickerSound').mockResolvedValue({
      uri: 'file:///packs/a/sound.opus', durationMs: 2000,
    });
    try {
      await renderTab([withSound]);
      await fireEvent.press(await screen.findByLabelText('Pack Katzen öffnen'));
      expect(await screen.findAllByLabelText(/^Sticker \d+ von .*mit Ton$/)).toHaveLength(1);
      await fireEvent.press(screen.getByLabelText(/^Sticker \d+ von .*mit Ton$/));
      expect(await screen.findByRole('button', { name: 'Ton abspielen' })).toBeTruthy();
      expect(screen.getByRole('progressbar', { name: 'Wiedergabefortschritt' }).props.accessibilityValue?.text).toBe('0,0 s von 2,0 s');
      expect(screen.getByLabelText('Ton')).toBeTruthy();
      expect(sound).toHaveBeenCalledWith('a', 'a_0.webp');
    } finally {
      sound.mockRestore();
    }
  });

  it('lists every pack by name', async () => {
    await renderTab([pack('a', 'Katzen', 5), pack('b', 'Memes', 12)]);
    expect(await screen.findByText('Katzen')).toBeTruthy();
    expect(screen.getByText('Memes')).toBeTruthy();
    expect(screen.getByText('5/30')).toBeTruthy();
    expect(screen.getByText('12/30')).toBeTruthy();
  });

  it('keeps the Pack-Liste / Alle Sticker switch full width in the grid layout (#285)', async () => {
    await renderTab([pack('a', 'Katzen', 2), pack('b', 'Hunde', 1)]);
    const full = () => StyleSheet.flatten(screen.getByTestId('pack-view-switch').props.style);
    expect(full().width).toBe('100%');
    await fireEvent.press(screen.getByLabelText('Pack-Anzeige'));
    const toggle = screen.queryByLabelText('Als Raster zeigen') ?? screen.getByLabelText('Als Liste zeigen');
    const before = toggle.props.accessibilityLabel;
    const after = before === 'Als Liste zeigen' ? 'Als Raster zeigen' : 'Als Liste zeigen';
    await fireEvent.press(toggle);
    // The sheet keeps its last content while it sinks away, so wait until it is gone.
    await waitFor(() => expect(screen.queryByLabelText(before)).toBeNull());
    expect(full().width).toBe('100%');
    await fireEvent.press(screen.getByLabelText('Pack-Anzeige'));
    expect(screen.getByLabelText(after)).toBeTruthy();
  });

  it('filters animated and still packs with the chips', async () => {
    const moving = { ...pack('b', 'Memes', 2), animated: true };
    await renderTab([pack('a', 'Katzen', 3), moving]);
    await fireEvent.press(await screen.findByText('Animiert'));
    expect(screen.queryByText('Katzen')).toBeNull();
    expect(screen.getByText('Memes')).toBeTruthy();
    await fireEvent.press(screen.getByText('Statisch'));
    expect(screen.getByText('Katzen')).toBeTruthy();
    expect(screen.queryByText('Memes')).toBeNull();
  });

  it('has the gear and the filter buttons', async () => {
    await renderTab([pack('a', 'Katzen', 3), pack('b', 'Memes', 2)]);
    expect(await screen.findByLabelText('Einstellungen')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Pack-Anzeige'));
    expect(screen.getByLabelText('Sticker suchen')).toBeTruthy();
    expect(screen.getByLabelText('Packs sortieren')).toBeTruthy();
    expect(screen.getByLabelText(/^Als (Raster|Liste) zeigen$/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Packs sortieren' }));
    expect(await screen.findByRole('radio', { name: 'Alphabetisch' })).toBeTruthy();
  });

  it('opens a pack and goes back to the list', async () => {
    await renderTab([pack('a', 'Katzen', 4)]);
    await fireEvent.press(await screen.findByLabelText('Pack Katzen öffnen'));
    expect(await screen.findByLabelText('Zurück zu den Packs')).toBeTruthy();
    expect(screen.queryByText('Packs')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Zurück zu den Packs'));
    expect(await screen.findByText('Packs')).toBeTruthy();
  });

  it('only opens the trash on a short tap', async () => {
    const getTrash = jest.spyOn(WaStickerBridge, 'getTrash').mockResolvedValue([
      {
        id: 'deleted',
        kind: 'pack',
        packId: 'old',
        packName: 'Altes Pack',
        animated: false,
        deletedAt: Date.now(),
        daysLeft: 30,
        stickerCount: 1,
        previewUri: null,
      },
    ]);
    try {
      await renderTab([pack('a', 'Katzen', 4)]);
      const trash = await screen.findByText('Mülleimer (1)');
      await userEvent.setup().longPress(trash);
      expect(screen.queryByText('Leeren')).toBeNull();
      expect(screen.queryByLabelText('Auswahl beenden')).toBeNull();

      await fireEvent.press(trash);
      expect(await screen.findByText('Leeren')).toBeTruthy();
    } finally {
      getTrash.mockRestore();
    }
  });

  it('creates a pack with the typed name', async () => {
    const onCreatePack = jest.fn<ChangeFn>(() => true);
    await renderTab([pack('a', 'Katzen', 4)], onCreatePack);
    await fireEvent.press(screen.getByLabelText('Neu erstellen'));
    await fireEvent.press(await screen.findByLabelText('Neues Pack'));
    await fireEvent.changeText(await screen.findByPlaceholderText('Pack-Name'), '  Hunde ');
    await fireEvent.press(screen.getByText('Anlegen'));
    expect(onCreatePack).toHaveBeenCalledWith('Hunde', false);
  });

  it('a request from the home tab opens the new-pack sheet', async () => {
    await renderTab([pack('a', 'Katzen', 4)], jest.fn<ChangeFn>(() => true), 123);
    expect(await screen.findByPlaceholderText('Pack-Name')).toBeTruthy();
  });

  it('keeps the sticker grid mounted when rotating a tablet in an open pack', async () => {
    const initialWindow = Dimensions.get('window');
    const initialScreen = Dimensions.get('screen');
    const setSize = (width: number, height: number) =>
      Dimensions.set({
        window: { ...initialWindow, width, height },
        screen: { ...initialScreen, width, height },
      });
    setSize(800, 1200);
    try {
      await renderTab([pack('a', 'Katzen', 4)]);
      await fireEvent.press(await screen.findByLabelText('Pack Katzen öffnen'));
      const tilesBefore = await screen.findAllByLabelText(/^Sticker \d+ von /);
      expect(tilesBefore).toHaveLength(4);
      const firstTile = tilesBefore[0];

      // Rotate to landscape (infoColumn flips false -> true).
      await act(() => {
        setSize(1200, 800);
      });
      const tilesAcross = await screen.findAllByLabelText(/^Sticker \d+ von /);
      expect(tilesAcross).toHaveLength(4);
      expect(tilesAcross[0]).toBe(firstTile);

      // Rotate back to portrait (infoColumn flips true -> false).
      await act(() => {
        setSize(800, 1200);
      });
      const tilesAfter = await screen.findAllByLabelText(/^Sticker \d+ von /);
      expect(tilesAfter).toHaveLength(4);
      expect(tilesAfter[0]).toBe(firstTile);
    } finally {
      await act(() => {
        Dimensions.set({ window: initialWindow, screen: initialScreen });
      });
    }
  });
});
