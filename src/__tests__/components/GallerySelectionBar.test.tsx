/** Selection bar content: texts and actions for every mode, busy state. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { GallerySelectionBar } from '../../components/CreateTab/GallerySelectionBar';
import { selectionBarModel, type SelectionBarState } from '../../components/CreateTab/selectionBarLogic';
import { BottomNav } from '../../components/BottomNav';
import { ThemeProvider } from '../../ThemeContext';
import type { MediaKind } from '../../types';

function stateFor(kinds: MediaKind[], busy = false) {
  const handlers = { onCancel: jest.fn(), onSingle: jest.fn(), onAnimation: jest.fn() };
  const state: SelectionBarState = { model: selectionBarModel(kinds), busy, handlers };
  return { state, handlers };
}

async function renderBar(state: SelectionBarState) {
  await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <GallerySelectionBar state={state} />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

describe('GallerySelectionBar', () => {
  it('1 photo: "Bearbeiten" opens the single path, × ends the selection, no ⋯', async () => {
    const { state, handlers } = stateFor(['static']);
    await renderBar(state);
    expect(screen.getByText('1 Foto')).toBeTruthy();
    expect(screen.queryByLabelText('Mehr Optionen')).toBeNull();
    await fireEvent.press(screen.getByText('Bearbeiten'));
    expect(handlers.onSingle).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByLabelText('Auswahl beenden'));
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
  });

  it('3 photos: "Animation" is the main action and has a spoken label', async () => {
    const { state, handlers } = stateFor(['static', 'static', 'static']);
    await renderBar(state);
    expect(screen.getByText('3 Fotos')).toBeTruthy();
    expect(screen.queryByText('Einzelsticker')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Animation aus 3 Fotos erstellen'));
    expect(handlers.onAnimation).toHaveBeenCalledTimes(1);
    expect(handlers.onSingle).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Mehr Optionen')).toBeTruthy();
  });

  it('mixed pick: "Einzelsticker" runs the single path, no animation button', async () => {
    const { state, handlers } = stateFor(['static', 'video']);
    await renderBar(state);
    expect(screen.getByText('2 Medien')).toBeTruthy();
    expect(screen.queryByText('Animation')).toBeNull();
    await fireEvent.press(screen.getByText('Einzelsticker'));
    expect(handlers.onSingle).toHaveBeenCalledTimes(1);
    expect(handlers.onAnimation).not.toHaveBeenCalled();
  });

  it('busy: shows the busy text and ignores taps', async () => {
    const { state, handlers } = stateFor(['static', 'static'], true);
    await renderBar(state);
    expect(screen.getByText('Animation wird erstellt …')).toBeTruthy();
    expect(screen.queryByText('Animation')).toBeNull();
    expect(screen.queryByLabelText('Mehr Optionen')).toBeNull();
    await fireEvent.press(screen.getByText('Animation wird erstellt …'));
    await fireEvent.press(screen.getByLabelText('Auswahl beenden'));
    expect(handlers.onAnimation).not.toHaveBeenCalled();
    expect(handlers.onCancel).not.toHaveBeenCalled();
  });
  it('reports its intrinsic content width on layout so BottomNav can morph to fit', async () => {
    const { state } = stateFor(['static']);
    const onContentWidth = jest.fn();
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <GallerySelectionBar state={state} onContentWidth={onContentWidth} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    const cancelBtn = screen.getByLabelText('Auswahl beenden');
    const row = cancelBtn.parent;
    expect(row).toBeTruthy();
    if (row) {
      await fireEvent(row, 'layout', { nativeEvent: { layout: { width: 238.4, height: 48 } } });
    }
    expect(onContentWidth).toHaveBeenCalledWith(239);
  });
});

describe('BottomNav selection mode', () => {
  it('hides the tabs from touch and screen readers while a selection is shown', async () => {
    const { state } = stateFor(['static', 'static']);
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <BottomNav active="create" onSelect={jest.fn()} selection={state} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    expect(screen.getByText('2 Fotos')).toBeTruthy();
    expect(screen.getByLabelText('Animation aus 2 Fotos erstellen')).toBeTruthy();
    // Tabs are in the tree but hidden from accessibility (only one bar is reachable).
    expect(screen.queryByText('Packs')).toBeNull();
  });

  it('shows the tabs and no selection content without a selection', async () => {
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <BottomNav active="create" onSelect={jest.fn()} selection={null} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    expect(screen.getByText('Packs')).toBeTruthy();
    expect(screen.queryByLabelText('Auswahl beenden')).toBeNull();
  });
});
