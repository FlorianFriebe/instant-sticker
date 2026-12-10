/** T1 (10.12.): the open "Text" tab shows Text / Stift / Sticker and a tap on it moves on. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ModeBar } from '../../components/EditorScreen/ModeBar';
import type { EditorMode } from '../../components/EditorScreen/editorOptions';
import { ThemeProvider } from '../../ThemeContext';

function show(mode: EditorMode, onSelect: (m: EditorMode) => void) {
  return render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <ModeBar mode={mode} onSelectMode={onSelect} modes={['crop', 'text', 'look']} layerTab="pen" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

describe('ModeBar with Text / Stift / Sticker', () => {
  it('shows the chosen sub-tab on the Text tab', async () => {
    await show('text', () => {});
    expect(screen.getByText('Stift')).toBeTruthy();
    expect(screen.queryByText('Text')).toBeNull();
  });

  it('a tap on the open Text tab asks for it again (the editor moves on)', async () => {
    const onSelect = jest.fn<(m: EditorMode) => void>();
    await show('text', onSelect);
    await fireEvent.press(screen.getByLabelText('Stift, nochmal tippen für Sticker'));
    expect(onSelect).toHaveBeenCalledWith('text');
  });

  it('a tap on another open tab does nothing', async () => {
    const onSelect = jest.fn<(m: EditorMode) => void>();
    await show('crop', onSelect);
    await fireEvent.press(screen.getByLabelText('Zuschnitt'));
    expect(onSelect).not.toHaveBeenCalled();
  });
});
