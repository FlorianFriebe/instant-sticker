/** Undo after a delete lives in the bottom bar for 3 s (#425). */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { undoOverlay } from '../../components/PacksTab/UndoBar';
import { noticeMs } from '../../app/noticeTime';
import { usePendingDelete } from '../../components/PacksTab/usePendingDelete';
import { ThemeProvider } from '../../ThemeContext';

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

const hook = async () => {
  const onDelete = jest.fn((_packId: string, _fileName: string): boolean | Promise<boolean> => true);
  const { result } = await renderHook(() => usePendingDelete(onDelete));
  return { onDelete, result };
};

it('deletes for good after four seconds', async () => {
  expect(noticeMs('long')).toBe(4000);
  const { onDelete, result } = await hook();
  await act(async () => result.current.schedule('p', ['a']));
  await act(async () => void jest.advanceTimersByTime(3900));
  expect(onDelete).not.toHaveBeenCalled();
  await act(async () => void jest.advanceTimersByTime(200));
  expect(onDelete).toHaveBeenCalledWith('p', 'a');
  expect(result.current.pending).toBeNull();
});

it('undo keeps the sticker', async () => {
  const { onDelete, result } = await hook();
  await act(async () => result.current.schedule('p', ['a']));
  await act(async () => result.current.undo());
  await act(async () => void jest.advanceTimersByTime(noticeMs('long') * 2));
  expect(onDelete).not.toHaveBeenCalled();
});

it('a second delete finishes the first one, a swipe finishes at once', async () => {
  const { onDelete, result } = await hook();
  await act(async () => result.current.schedule('p', ['a']));
  await act(async () => result.current.schedule('p', ['b']));
  expect(onDelete.mock.calls).toEqual([['p', 'a']]);
  expect(result.current.pending?.fileNames).toEqual(['b']);
  await act(async () => result.current.commit());
  expect(onDelete.mock.calls).toEqual([['p', 'a'], ['p', 'b']]);
});

it('keeps stickers hidden until they are gone, and stops at the first that stays', async () => {
  const { onDelete, result } = await hook();
  let answer: (ok: boolean) => void = () => {};
  onDelete.mockImplementation(() => new Promise<boolean>((resolve) => { answer = resolve; }));
  await act(async () => result.current.schedule('p', ['a', 'b']));
  await act(async () => void jest.advanceTimersByTime(noticeMs('long')));
  expect(result.current.pending).toBeNull();
  expect(result.current.hidden('p')).toEqual(['a', 'b']);
  expect(result.current.hidden('other')).toEqual([]);
  await act(async () => answer(false));
  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(result.current.hidden('p')).toEqual([]);
});

it('shows message and button as bar content', async () => {
  const onUndo = jest.fn();
  const bar = undoOverlay('k', { message: '3 Sticker gelöscht', onUndo, onDismiss: jest.fn() });
  await render(<ThemeProvider><GestureHandlerRootView>{bar.content}</GestureHandlerRootView></ThemeProvider>);
  expect(screen.getByText('3 Sticker gelöscht')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Rückgängig' }));
  expect(onUndo).toHaveBeenCalledTimes(1);
});
