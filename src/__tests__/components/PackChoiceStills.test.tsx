/** Pack choice and "Pack ist voll" show still frames, never the animated files (#423). */
import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PackCard } from '../../components/PreviewExportModal/PackCard';
import { PackFullSheet } from '../../components/PreviewExportModal/PackFullSheet';
import { ThemeProvider } from '../../ThemeContext';
import type { StickerItemInfo, StickerPackInfo } from '../../types';

const stickers = Array.from({ length: 30 }, (_, i) => ({
  fileName: `${i}.webp`,
  fileUri: `file:///live/${i}.webp`,
  stillUri: `file:///still/${i}.webp`,
  createdAt: 1,
  isPlaceholder: false,
})) as StickerItemInfo[];
const pack = { identifier: 'g', name: 'GIFs', animated: true, realStickerCount: 30, stickers } as StickerPackInfo;
const next = { ...pack, identifier: 'g2', name: 'GIFs 2', realStickerCount: 6 };

it('pack card uses stills', async () => {
  await render(<ThemeProvider><PackCard name="GIFs" subtitle="30 von 30" stickers={stickers} selected={false} /></ThemeProvider>);
  const tree = JSON.stringify(screen.toJSON());
  expect(tree).toContain('/still/0.webp');
  expect(tree).not.toContain('/live/');
});

it('full pack sheet uses stills and goes on in the pack with room', async () => {
  const onNewPack = jest.fn();
  await render(
    <ThemeProvider><GestureHandlerRootView>
      <PackFullSheet pack={pack} newPackName="GIFs 3" nextPack={next} onReplace={jest.fn()} onNewPack={onNewPack} onOtherPack={jest.fn()} />
    </GestureHandlerRootView></ThemeProvider>
  );
  const tree = JSON.stringify(screen.toJSON());
  expect(tree).toContain('/still/29.webp');
  expect(tree).not.toContain('/live/');
  expect(screen.queryByText(/GIFs 3/)).toBeNull();
  await fireEvent.press(screen.getByText('Weiter in „GIFs 2“'));
  await fireEvent.press(screen.getByText('In „GIFs 2“ speichern'));
  expect(onNewPack).toHaveBeenCalledTimes(1);
});
