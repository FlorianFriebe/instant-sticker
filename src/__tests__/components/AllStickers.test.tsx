import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AllStickersView } from '../../components/AllStickers';
import { ThemeProvider } from '../../ThemeContext';
import { WaStickerBridge } from '../../native/waSticker';
import type { StickerPackInfo } from '../../types';

function pack(id: string, animated: boolean, emojis: string[]): StickerPackInfo {
  return {
    identifier: id,
    name: id,
    animated,
    imageDataVersion: '1',
    addedToWhatsApp: false,
    realStickerCount: emojis.length,
    totalStickerCount: emojis.length,
    stickers: emojis.map((e, i) => ({
      fileName: `${id}_${i}.webp`,
      fileUri: `file:///packs/${id}/${i}.webp`,
      emojis: [e],
      isPlaceholder: false,
      sizeBytes: 1,
      createdAt: i,
    })),
  };
}

const packs = [pack('Bilder', false, ['😂', '😴']), pack('Gifs', true, ['🔥'])];

type Open = (packId: string, fileName: string) => void;

async function renderView(onOpenSticker = jest.fn<Open>()) {
  await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <AllStickersView
          packs={packs}
          viewSwitch={() => null} coveredTop={0} startOffset={0}
          onOpenSticker={onOpenSticker}
          onRefresh={jest.fn<() => void>()}
          showToast={jest.fn<(m: string) => void>()}
        />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  return onOpenSticker;
}

describe('Alle Sticker', () => {
  it('loads its zoom size from the library-specific preference', async () => {
    const read = jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue('5');
    try {
      await renderView();
      expect(read.mock.calls.some(([key]) => key.startsWith('allStickers.galleryColumns'))).toBe(true);
    } finally {
      read.mockRestore();
    }
  });

  it('shows every sticker and opens one large', async () => {
    const open = await renderView();
    expect(screen.getAllByLabelText(/Sticker aus/)).toHaveLength(3);
    await fireEvent.press(screen.getAllByLabelText('Sticker aus Gifs')[0]!);
    expect(open).toHaveBeenCalledWith('Gifs', 'Gifs_0.webp');
  });

  it('filters GIFs and explains empty favourites', async () => {
    await renderView();
    await fireEvent.press(screen.getByText('Animiert'));
    expect(screen.getAllByLabelText(/Sticker aus/)).toHaveLength(1);
    await fireEvent.press(screen.getByText('Favoriten'));
    expect(screen.getByText(/Noch keine Favoriten/)).toBeTruthy();
  });

  it('selects with a long press and offers the actions', async () => {
    await renderView();
    await fireEvent(screen.getAllByLabelText('Sticker aus Bilder')[0]!, 'longPress');
    expect(screen.getByLabelText('In Pack kopieren')).toBeTruthy();
    expect(screen.getByLabelText('Favorit')).toBeTruthy();
  });

  it('keeps the selected duplicate and removes the filter after cleaning the group', async () => {
    const find = jest.spyOn(WaStickerBridge, 'findDuplicateStickers').mockResolvedValue([['Bilder/Bilder_0.webp', 'Bilder/Bilder_1.webp']]);
    const remove = jest.spyOn(WaStickerBridge, 'deleteSticker').mockResolvedValue([]);
    try {
      await renderView();
      await fireEvent.press(await screen.findByText('Doppelte'));
      const copies = screen.getAllByRole('button', { name: 'Sticker aus Bilder behalten' });
      expect(screen.getByRole('button', { name: 'Sticker aus Bilder behalten', selected: true })).toBe(copies[0]);
      await fireEvent.press(copies[1]!);
      await fireEvent.press(screen.getByText('Kopien löschen'));
      expect(remove).toHaveBeenCalledWith('Bilder', 'Bilder_0.webp');
      expect(screen.queryByText('Doppelte')).toBeNull();
    } finally {
      find.mockRestore();
      remove.mockRestore();
    }
  });
});
