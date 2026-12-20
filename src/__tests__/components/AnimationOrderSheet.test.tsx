/** Animation order sheet: numbering, reorder by accessibility action, confirm order, Zurück keeps it. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AnimationOrderSheet } from '../../components/CreateTab/AnimationOrderSheet';
import { moveByOffset } from '../../components/CreateTab/animationOrder';
import { ThemeProvider } from '../../ThemeContext';
import type { GalleryMediaItem } from '../../types';

const item = (id: string): GalleryMediaItem => ({
  id,
  uri: `content://media/${id}`,
  kind: 'static',
  width: 10,
  height: 10,
  durationMs: 0,
  dateAddedSec: 0,
  isFavorite: false,
  mimeType: 'image/jpeg',
  displayName: id,
});

async function open(ids: string[], busy = false) {
  const fns = { onChangeOrder: jest.fn<(ids: string[]) => void>(), onRemove: jest.fn(), onClose: jest.fn(), onConfirm: jest.fn() };
  await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <AnimationOrderSheet visible items={ids.map(item)} busy={busy} {...fns} />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  return fns;
}

const action = (label: string, name: string) =>
  fireEvent(screen.getByLabelText(label), 'accessibilityAction', { nativeEvent: { actionName: name } });

describe('AnimationOrderSheet', () => {
  it('shows headline, info, count and a numbered strip', async () => {
    await open(['a', 'b', 'c']);
    expect(screen.getAllByText('Animation erstellen')).toHaveLength(2); // headline + primary
    expect(screen.getByText('Fotos in dieser Reihenfolge')).toBeTruthy();
    expect(screen.getByText('3 Fotos')).toBeTruthy();
    expect(screen.getByLabelText('Foto 1 von 3')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('"Nach hinten" / "Nach vorne" report the new id order', async () => {
    const fns = await open(['a', 'b', 'c']);
    await action('Foto 1 von 3', 'back');
    expect(fns.onChangeOrder).toHaveBeenLastCalledWith(['b', 'a', 'c']);
    await action('Foto 3 von 3', 'front');
    expect(fns.onChangeOrder).toHaveBeenLastCalledWith(['a', 'c', 'b']);
    expect(moveByOffset(['a', 'b', 'c'], 'a', 1)).toEqual(['b', 'a', 'c']);
  });

  it('× removes that photo by id', async () => {
    const fns = await open(['a', 'b', 'c']);
    await fireEvent.press(screen.getByLabelText('Foto 2 entfernen'));
    expect(fns.onRemove).toHaveBeenCalledWith('b');
  });

  it('confirm and Zurück call their handlers', async () => {
    const fns = await open(['a', 'b']);
    await fireEvent.press(screen.getByText('Zurück'));
    expect(fns.onClose).toHaveBeenCalledTimes(1);
    expect(fns.onConfirm).not.toHaveBeenCalled();
    await fireEvent.press(screen.getAllByText('Animation erstellen')[1]!);
    expect(fns.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('with fewer than 2 photos the primary does nothing and a hint explains why', async () => {
    const fns = await open(['a']);
    expect(screen.getByText(/mindestens 2 Fotos/)).toBeTruthy();
    await fireEvent.press(screen.getAllByText('Animation erstellen')[1]!);
    expect(fns.onConfirm).not.toHaveBeenCalled();
  });
});
