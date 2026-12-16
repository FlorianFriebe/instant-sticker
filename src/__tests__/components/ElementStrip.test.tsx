import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ElementStrip } from '../../components/EditorScreen/text/ElementStrip';
import { TextTools } from '../../components/EditorScreen/text/TextTools';
import { DEFAULT_TEXT_STYLE } from '../../components/EditorScreen/editorOptions';
import type { CanvasElement } from '../../components/EditorScreen/text/elementList';
import { ThemeProvider } from '../../ThemeContext';
import { LayerPopover } from '../../components/EditorScreen/text/LayerPopover';

const elements: CanvasElement[] = [
  { kind: 'text', id: 't1', label: 'HALLO', num: 1 },
  { kind: 'emoji', id: 't2', label: '😺' },
  { kind: 'line', index: 0, color: '#FF0000' },
];

describe('ElementStrip', () => {
  it('selects layers and keeps the delete button on the selected pen line', async () => {
    const onSelect = jest.fn();
    const onRemove = jest.fn();
    const onReorder = jest.fn();
    await render(
      <GestureHandlerRootView><ThemeProvider>
        <ElementStrip
          elements={elements}
          selectedId="t2"
          selectedLine={0}
          onSelect={onSelect}
          onRemove={onRemove}
          onMenu={() => {}}
          onReorder={onReorder}
        />
      </ThemeProvider></GestureHandlerRootView>
    );
    await fireEvent.press(screen.getByLabelText('Linie 1'));
    expect(onSelect).toHaveBeenCalledWith(elements[2]);
    expect(screen.getByLabelText('Bild, unten fest')).toBeTruthy();
    expect(screen.queryByLabelText('Text 1: HALLO löschen')).toBeNull();
    expect(screen.queryByLabelText('Sticker 😺 löschen')).toBeNull();
    expect(screen.queryByLabelText('Seitenverhältnis halten')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Linie 1 löschen'));
    expect(onRemove).toHaveBeenCalledWith(elements[2]);
    await fireEvent(screen.getByLabelText('Sticker 😺'), 'accessibilityAction', { nativeEvent: { actionName: 'backward' } });
    expect(onReorder).toHaveBeenCalledWith('t2', 0);
  });
});

describe('LayerPopover', () => {
  it('shows the active layer settings and updates opacity through an accessibility action', async () => {
    const onChange = jest.fn();
    const onToggleClip = jest.fn();
    await render(
      <ThemeProvider>
        <LayerPopover
          item={{ id: 't1', text: 'HALLO', style: DEFAULT_TEXT_STYLE, box: { x: 0.5, y: 0.5, w: 0.5, h: 0.25 }, clip: true }}
          layer={{ kind: 'text', id: 't1', label: 'HALLO', num: 1 }}
          anchor={null}
          canCopy
          onClose={() => {}}
          onCopy={() => {}}
          onDelete={() => {}}
          onPrecise={() => {}}
          onChange={onChange}
          onToggleRatio={() => {}}
          onToggleClip={onToggleClip}
        />
      </ThemeProvider>
    );
    await fireEvent.press(screen.getByRole('switch', { name: 'Am Bildrand abschneiden' }));
    expect(onToggleClip).toHaveBeenCalledTimes(1);
    await fireEvent(screen.getByRole('adjustable', { name: 'Deckkraft' }), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });
    expect(onChange).toHaveBeenCalledWith({ opacity: 0.95 });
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
