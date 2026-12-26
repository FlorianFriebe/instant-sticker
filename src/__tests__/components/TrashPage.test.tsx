/** Verifies that emptying the trash is offered only when there are deleted items, and that nothing is deleted without a yes. */
import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { TrashPage } from '../../components/PacksTab/TrashPage';
import { ThemeProvider } from '../../ThemeContext';
import type { TrashItem } from '../../types';

const item: TrashItem = {
  id: 'deleted-pack',
  kind: 'pack',
  packId: 'original-pack',
  packName: 'Testpack',
  animated: false,
  deletedAt: 0,
  daysLeft: 30,
  stickerCount: 1,
  previewUri: null,
};

const setup = async (items: TrashItem[]) => {
  const onEmpty = jest.fn();
  const onDelete = jest.fn();
  const page = (list: TrashItem[]) => (
    <ThemeProvider>
      <TrashPage visible items={list} onClose={() => {}} onRestore={() => {}} onDelete={onDelete} onEmpty={onEmpty} />
    </ThemeProvider>
  );
  const view = await render(page(items));
  return { onEmpty, onDelete, show: (list: TrashItem[]) => view.rerender(page(list)) };
};

it('offers Leeren for a populated trash and removes the action when it is empty', async () => {
  const { show } = await setup([item]);
  expect(screen.getByText('Leeren')).toBeTruthy();
  await show([]);
  expect(screen.queryByText('Leeren')).toBeNull();
  expect(screen.getByText('Der Mülleimer ist leer.')).toBeTruthy();
});

it('asks before emptying; "Abbrechen" keeps everything', async () => {
  const { onEmpty } = await setup([item, { ...item, id: 'second' }]);
  await fireEvent.press(screen.getByText('Leeren'));
  expect(screen.getByText('Mülleimer leeren?')).toBeTruthy();
  expect(onEmpty).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Abbrechen'));
  expect(onEmpty).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Leeren'));
  await fireEvent.press(screen.getByText('Alles endgültig löschen'));
  expect(onEmpty).toHaveBeenCalledTimes(1);
});

it('asks before deleting a single item for good', async () => {
  const { onDelete, onEmpty } = await setup([item]);
  await fireEvent.press(screen.getByLabelText('Endgültig löschen'));
  expect(onDelete).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('Endgültig löschen'));
  expect(onDelete).toHaveBeenCalledWith('deleted-pack');
  expect(onEmpty).not.toHaveBeenCalled();
});
