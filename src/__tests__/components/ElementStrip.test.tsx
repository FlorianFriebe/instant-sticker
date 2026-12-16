import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ElementStrip } from '../../components/EditorScreen/text/ElementStrip';
import { TextTools } from '../../components/EditorScreen/text/TextTools';
import { DEFAULT_TEXT_STYLE } from '../../components/EditorScreen/editorOptions';
import type { CanvasElement } from '../../components/EditorScreen/text/elementList';
import { ThemeProvider } from '../../ThemeContext';

const elements: CanvasElement[] = [
  { kind: 'text', id: 't1', label: 'HALLO', num: 1 },
  { kind: 'emoji', id: 't2', label: '😺' },
  { kind: 'line', index: 0, color: '#FF0000' },
];

describe('ElementStrip', () => {
  it('shows texts and stickers in drawing order behind the picture tile, × only on the selected line', async () => {
    const onSelect = jest.fn();
    const onRemove = jest.fn();
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <ElementStrip elements={elements} selectedId="t2" selectedLine={0} onSelect={onSelect} onRemove={onRemove} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    expect(screen.getByLabelText('Bild, unten fest')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Text 1: HALLO'));
    expect(onSelect).toHaveBeenCalledWith(elements[0]);
    // Texts and stickers have no ×, chain or scissor any more: all of that is in the menu.
    expect(screen.queryByLabelText('Sticker 😺 löschen')).toBeNull();
    expect(screen.queryByLabelText('Seitenverhältnis halten')).toBeNull();
    expect(screen.getByLabelText('Text 1: HALLO verschieben')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Linie 1 löschen'));
    expect(onRemove).toHaveBeenCalledWith(elements[2]);
  });

  it('opens the menu on a long press', async () => {
    const onMenu = jest.fn();
    await render(
      <GestureHandlerRootView>
        <ThemeProvider>
          <ElementStrip elements={elements} selectedId={null} selectedLine={null} onSelect={() => {}} onRemove={() => {}} onMenu={onMenu} />
        </ThemeProvider>
      </GestureHandlerRootView>
    );
    await fireEvent(screen.getByLabelText('Sticker 😺'), 'longPress');
    await waitFor(() => expect(onMenu).toHaveBeenCalled());
    expect((onMenu.mock.calls[0] as unknown[])[0]).toEqual(elements[1]);
  });
});

describe('TextTools', () => {
  it('shows every setting on one page and opens the outline below "Farbe"', async () => {
    const onToggleOpen = jest.fn();
    const onChange = jest.fn();
    await render(
      <ThemeProvider>
        <TextTools
          textStyle={DEFAULT_TEXT_STYLE}
          onChangeTextStyle={onChange}
          open={null}
          onToggleOpen={onToggleOpen}
          recentColors={[]}
          onRememberColor={() => {}}
          stillSource
        />
      </ThemeProvider>
    );
    for (const label of ['Schrift Meme', 'Fett', 'Textfarbe', 'Textkontur', 'Effekt Wackeln']) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    await fireEvent.press(screen.getByLabelText('Textkontur'));
    expect(onToggleOpen).toHaveBeenCalledWith('outline');
    expect(screen.queryByLabelText('Form Banner')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Effekt Wackeln'));
    expect(onChange).toHaveBeenCalledWith({ anim: 'wiggle' });
  });
});
