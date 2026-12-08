import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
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
  it('selects any element and deletes the selected one with ×', async () => {
    const onSelect = jest.fn();
    const onRemove = jest.fn();
    const onToggleClip = jest.fn();
    await render(
      <ThemeProvider>
        <ElementStrip
          elements={elements}
          selectedId="t2"
          selectedLine={null}
          onSelect={onSelect}
          onRemove={onRemove}
          locked
          onToggleLock={() => {}}
          clipped={false}
          onToggleClip={onToggleClip}
        />
      </ThemeProvider>
    );
    await fireEvent.press(screen.getByLabelText('Linie 1'));
    expect(onSelect).toHaveBeenCalledWith(elements[2]);
    // Only the selected sticker has a delete button.
    expect(screen.queryByLabelText('Text 1: HALLO löschen')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Sticker 😺 löschen'));
    expect(onRemove).toHaveBeenCalledWith(elements[1]);
    expect(screen.getByLabelText('Seitenverhältnis halten')).toBeTruthy();
    // New layers stay whole; the scissor cuts them at the picture's edge.
    await fireEvent.press(screen.getByLabelText('Ganz zeigen, auch über den Bildrand'));
    expect(onToggleClip).toHaveBeenCalled();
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
