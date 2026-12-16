/** Verifies accessible precision adjustments and aspect-ratio locking in the element menu. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '../../ThemeContext';
import { DEFAULT_TEXT_STYLE } from '../../components/EditorScreen/editorOptions';
import { ElementMenuSheet } from '../../components/EditorScreen/text/ElementMenuSheet';
import type { MemeTextBox } from '../../types';

async function show(pinned = false) {
  const onChangeBox = jest.fn<(box: MemeTextBox) => void>();
  const box = { x: 0.5, y: 0.5, w: 0.5, h: 0.25, r: 0 };
  await render(
    <ThemeProvider>
      <ElementMenuSheet
        item={{ id: 'one', text: 'Moin', style: DEFAULT_TEXT_STYLE, box, pinned }}
        isBack
        isFront
        canCopy
        onClose={() => {}}
        onMove={() => {}}
        onCopy={() => {}}
        onChange={() => {}}
        onChangeBox={onChangeBox}
        onToggleRatio={() => {}}
        aspect={1}
      />
    </ThemeProvider>
  );
  return { box, onChangeBox };
}

describe('ElementMenuSheet', () => {
  it('moves one percent horizontally through an accessibility action', async () => {
    const { box, onChangeBox } = await show();
    await fireEvent(screen.getByRole('adjustable', { name: 'Horizontale Position' }), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onChangeBox).toHaveBeenLastCalledWith({ ...box, x: 0.51 });
  });

  it('keeps the aspect ratio when changing width', async () => {
    const { box, onChangeBox } = await show();
    await fireEvent(screen.getByRole('adjustable', { name: 'Breite' }), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onChangeBox).toHaveBeenLastCalledWith({ ...box, w: 0.51, h: 0.255 });
  });

  it('disables transform controls for a pinned element', async () => {
    await show(true);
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
