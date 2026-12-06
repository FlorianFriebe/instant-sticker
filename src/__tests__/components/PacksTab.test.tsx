import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PacksTab } from '../../components/PacksTab';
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

async function renderTab(
  packs: StickerPackInfo[],
  onCreatePack = jest.fn<AnyFn>(),
  createPackRequest: number | null = null
) {
  const noop = jest.fn<AnyFn>();
  return await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <PacksTab
          packs={packs}
          onRefresh={noop}
          onCreatePack={onCreatePack}
          onRenamePack={noop}
          onDeletePack={noop}
          onDeleteSticker={noop}
          onSetPackTrayIcon={noop}
          onActivatePack={noop}
          onNewSticker={noop}
          onStartSticker={noop}
          onAdjustSticker={noop}
          stickerSources={[]}
          createPackRequest={createPackRequest}
        />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

describe('Packs tab', () => {
  it('lists every pack by name', async () => {
    await renderTab([pack('a', 'Katzen', 5), pack('b', 'Memes', 12)]);
    expect(await screen.findByText('Katzen')).toBeTruthy();
    expect(screen.getByText('Memes')).toBeTruthy();
  });

  it('opens a pack and goes back to the list', async () => {
    await renderTab([pack('a', 'Katzen', 4)]);
    await fireEvent.press(await screen.findByLabelText('Pack Katzen öffnen'));
    expect(await screen.findByLabelText('Zurück zu den Packs')).toBeTruthy();
    expect(screen.queryByText('Packs')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Zurück zu den Packs'));
    expect(await screen.findByText('Packs')).toBeTruthy();
  });

  it('creates a pack with the typed name', async () => {
    const onCreatePack = jest.fn<AnyFn>();
    await renderTab([pack('a', 'Katzen', 4)], onCreatePack);
    await fireEvent.press(screen.getByLabelText('Neu erstellen'));
    await fireEvent.press(await screen.findByLabelText('Neues Pack'));
    await fireEvent.changeText(await screen.findByPlaceholderText('Pack-Name'), '  Hunde ');
    await fireEvent.press(screen.getByText('Anlegen'));
    expect(onCreatePack).toHaveBeenCalledWith('Hunde', false);
  });

  it('a request from the home tab opens the new-pack sheet', async () => {
    await renderTab([pack('a', 'Katzen', 4)], jest.fn<AnyFn>(), 123);
    expect(await screen.findByPlaceholderText('Pack-Name')).toBeTruthy();
  });
});
