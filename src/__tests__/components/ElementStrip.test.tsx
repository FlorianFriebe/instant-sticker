import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ElementStrip } from '../../components/EditorScreen/text/ElementStrip';
import { TextTools } from '../../components/EditorScreen/text/TextTools';
import { DEFAULT_TEXT_STYLE } from '../../components/EditorScreen/editorOptions';
import type { CanvasElement } from '../../components/EditorScreen/text/elementList';
import { ThemeProvider } from '../../ThemeContext';

const elements: CanvasElement[] = [
  { kind: 'text', id: 't1', label: 'HALLO', num: 1 },
  { kind: 'emoji', id: 't2', label: '😺' },
  { kind: 'line', id: 'l1', num: 1, color: '#FF0000' },
];

describe('ElementStrip', () => {
  it('selects layers and shows the delete button only in the selected chip', async () => {
    const onSelect = jest.fn();
    const onRemove = jest.fn();
    const onDeselect = jest.fn();
    const onReorder = jest.fn();
    await render(
      <GestureHandlerRootView><ThemeProvider>
        <ElementStrip
          elements={elements}
          selectedId="l1"
          onSelect={onSelect}
          onDeselect={onDeselect}
          onRemove={onRemove}
          onMenu={() => {}}
          onReorder={onReorder}
        />
      </ThemeProvider></GestureHandlerRootView>
    );
    await fireEvent.press(screen.getByLabelText('Element abwählen'));
    expect(onDeselect).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByLabelText('Linie 1'));
    expect(onSelect).toHaveBeenCalledWith(elements[2]);
    expect(screen.queryByLabelText('Bild, unten fest')).toBeNull();
    expect(screen.queryByLabelText('Text 1: HALLO löschen')).toBeNull();
    expect(screen.queryByLabelText('Sticker 😺 löschen')).toBeNull();
    expect(screen.queryByLabelText('Seitenverhältnis halten')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Linie 1 löschen'));
    expect(onRemove).toHaveBeenCalledWith(elements[2]);
    await fireEvent(screen.getByLabelText('Sticker 😺'), 'accessibilityAction', { nativeEvent: { actionName: 'backward' } });
    expect(onReorder).toHaveBeenCalledWith('t2', 0);
    await fireEvent(screen.getByLabelText('Linie 1'), 'accessibilityAction', { nativeEvent: { actionName: 'backward' } });
    expect(onReorder).toHaveBeenCalledWith('l1', 1);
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
