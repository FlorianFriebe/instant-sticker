/** Layer card (long press on a chip): every setting in one grid, switching layers, no dimming. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider } from '../../ThemeContext';
import { DEFAULT_TEXT_STYLE } from '../../components/EditorScreen/editorOptions';
import { LayerCard, type LayerFlags } from '../../components/EditorScreen/text/LayerCard';
import type { MemeTextBox } from '../../types';

async function show({ pinned = false, index = 0, locked = false } = {}) {
  const fns = {
    onChangeBox: jest.fn<(box: MemeTextBox) => void>(),
    onChange: jest.fn<(change: LayerFlags) => void>(),
    onPrev: jest.fn(), onNext: jest.fn(), onDone: jest.fn(), onDelete: jest.fn(),
    onToggleRatio: jest.fn(), onToggleClip: jest.fn(),
  };
  const box = { x: 0.31, y: 0.5, w: 0.5, h: 0.25, r: 0 };
  await render(
    <GestureHandlerRootView><ThemeProvider>
      <LayerCard
        item={{ id: 'one', text: 'Moin', style: DEFAULT_TEXT_STYLE, box, pinned, locked }}
        index={index}
        count={3}
        canCopy
        onCopy={() => {}}
        isBack={index === 0}
        isFront={index === 2}
        onMove={() => {}}
        aspect={1}
        {...fns}
      />
    </ThemeProvider></GestureHandlerRootView>
  );
  return { box, ...fns };
}

const increment = { nativeEvent: { actionName: 'increment' } };

describe('LayerCard', () => {
  it('shows the layer in the header and switches or closes without a dialog', async () => {
    const { onPrev, onNext, onDone } = await show({ index: 1 });
    // No dialog and no backdrop: the picture stays fully visible.
    expect(JSON.stringify(screen.toJSON())).not.toContain('"type":"Modal"');
    expect(screen.getByLabelText('Ebene 2 von 3')).toBeTruthy();
    expect(screen.getByText('Moin')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Nächste Ebene'));
    expect(onNext).toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Vorige Ebene'));
    expect(onPrev).toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Fertig'));
    expect(onDone).toHaveBeenCalled();
  });

  it('disables "Vorige Ebene" on the first layer and deletes', async () => {
    const { onDelete } = await show();
    expect(screen.getByLabelText('Vorige Ebene')).toBeDisabled();
    expect(screen.getByLabelText('Nach hinten')).toBeDisabled();
    await fireEvent.press(screen.getByLabelText('Löschen'));
    expect(onDelete).toHaveBeenCalled();
  });

  it('cycles the horizontal alignment from "not aligned" to left', async () => {
    const { box, onChangeBox } = await show();
    await fireEvent.press(screen.getByLabelText('Waagrecht ausrichten, nicht ausgerichtet'));
    expect(onChangeBox).toHaveBeenLastCalledWith({ ...box, x: 0.25 });
  });

  it('flips, cuts and toggles the aspect-ratio chain', async () => {
    const { onChange, onToggleClip, onToggleRatio } = await show();
    await fireEvent.press(screen.getByLabelText('Waagrecht spiegeln'));
    expect(onChange).toHaveBeenCalledWith({ flipX: true });
    await fireEvent.press(screen.getByRole('switch', { name: 'Am Bildrand abschneiden' }));
    expect(onToggleClip).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('switch', { name: 'Seitenverhältnis halten' }));
    expect(onToggleRatio).toHaveBeenCalled();
  });

  it('moves one percent horizontally through an accessibility action', async () => {
    const { box, onChangeBox } = await show();
    await fireEvent(screen.getByRole('adjustable', { name: 'Horizontale Position' }), 'accessibilityAction', increment);
    expect(onChangeBox).toHaveBeenLastCalledWith({ ...box, x: 0.32 });
  });

  it('keeps the aspect ratio when changing width', async () => {
    const { box, onChangeBox } = await show({ locked: true });
    await fireEvent(screen.getByRole('adjustable', { name: 'Breite' }), 'accessibilityAction', increment);
    expect(onChangeBox).toHaveBeenLastCalledWith({ ...box, w: 0.51, h: 0.255 });
  });

  it('disables transform controls for a pinned element', async () => {
    await show({ pinned: true });
    expect(screen.getByRole('adjustable', { name: 'Horizontale Position' })).toBeDisabled();
  });

  it('accepts a decimal comma from the keyboard', async () => {
    const { box, onChangeBox } = await show();
    await fireEvent(screen.getByRole('adjustable', { name: 'Horizontale Position' }), 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });
    const field = screen.getByLabelText('Horizontale Position');
    await fireEvent.changeText(field, '12,5');
    await fireEvent(field, 'submitEditing');
    expect(onChangeBox).toHaveBeenLastCalledWith({ ...box, x: 0.125 });
  });
});
