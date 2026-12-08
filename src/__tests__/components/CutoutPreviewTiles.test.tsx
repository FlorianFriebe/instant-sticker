/** Empty "Freistellen" tab: preview tiles apply a look once the subject is found. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CutoutPreviewTiles } from '../../components/EditorScreen/cutout/CutoutPreviewTiles';
import type { CutoutPreset } from '../../components/EditorScreen/cutout/useCutout';
import { ThemeProvider } from '../../ThemeContext';

async function setup(previewUri: string | null) {
  const onPick = jest.fn<(preset: CutoutPreset) => void>();
  await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <CutoutPreviewTiles sourceUri="file:///a.png" previewUri={previewUri} onPick={onPick} />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  return onPick;
}

describe('CutoutPreviewTiles', () => {
  it('shows four tiles', async () => {
    await setup(null);
    for (const label of ['Original', 'Motiv', 'Mit Kontur', 'Auf Weiß']) expect(screen.getByText(label)).toBeTruthy();
  });

  it('applies the tapped look', async () => {
    const onPick = await setup('file:///cut.png');
    await fireEvent.press(screen.getByText('Mit Kontur'));
    await fireEvent.press(screen.getByText('Auf Weiß'));
    await fireEvent.press(screen.getByText('Original'));
    expect(onPick.mock.calls).toEqual([['outline'], ['white']]);
  });

  it('waits for the subject before a tile can be tapped', async () => {
    const onPick = await setup(null);
    await fireEvent.press(screen.getByText('Motiv'));
    expect(onPick).not.toHaveBeenCalled();
  });
});
