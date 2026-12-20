/** Hilfe row: the "Ecken" button is selected (dark) only while a fill is chosen (#331). */
import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { FormatTiles } from '../../components/EditorScreen/crop/FormatTiles';
import { RATIO_PILLS } from '../../components/EditorScreen/editorOptions';
import { ThemeProvider } from '../../ThemeContext';

const noop = () => {};
const help = { magnet: false, grid: false, zoom: false, flash: null, hintSeen: true, toggle: noop, tapped: noop, showTapHint: noop };

async function show(cornerFillName: string | null) {
  await render(
    <GestureHandlerRootView><ThemeProvider>
      <FormatTiles aspectLock="free" unlockedCropMode="free" onSelectAspect={noop} onAutoCrop={noop} onFull={noop}
        onSubject={noop} pills={[...RATIO_PILLS]} defaults={[...RATIO_PILLS]} onEditPill={noop} landscape={false}
        onLandscape={noop} inset={{ pixels: 0, min: -10, max: 10, set: noop }} help={help}
        cornerFillName={cornerFillName} onOpenCornerFill={noop} />
    </ThemeProvider></GestureHandlerRootView>
  );
  return screen.getByLabelText(`Ecken füllen: ${cornerFillName ?? 'Aus'}`);
}

describe('FormatTiles › Ecken', () => {
  it('is grey while no fill is chosen', async () => {
    expect((await show(null)).props.accessibilityState?.selected).toBe(false);
  });
  it('is selected while a fill is chosen, still named Ecken', async () => {
    expect((await show('Verlauf')).props.accessibilityState?.selected).toBe(true);
    // The word stays "Ecken" (#340); the fill shows only in the window.
    expect(screen.getByText('Ecken')).toBeTruthy();
    expect(screen.queryByText('Verlauf')).toBeNull();
  });
});
