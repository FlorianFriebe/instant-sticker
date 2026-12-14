/** Verifies that emptying the trash is offered only when there are deleted items. */
import React from 'react';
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

it('offers Leeren for a populated trash and removes the action when it is empty', async () => {
  const empty = jest.fn();
  const page = (items: TrashItem[]) => (
    <ThemeProvider>
      <TrashPage
        visible
        items={items}
        onClose={() => {}}
        onRestore={() => {}}
        onDelete={() => {}}
        onEmpty={empty}
      />
    </ThemeProvider>
  );
  const view = await render(page([item]));
  await fireEvent.press(screen.getByText('Leeren'));
  expect(empty).toHaveBeenCalledTimes(1);
  await view.rerender(page([]));
  expect(screen.queryByText('Leeren')).toBeNull();
  expect(screen.getByText('Der Mülleimer ist leer.')).toBeTruthy();
});
