/** A delayed close callback must never unmount a later modal transition. */
import { expect, it, jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';
import { PageModal } from '../../components/ui/PageModal';
import { DialogCard } from '../../components/ui/DialogCard';
import { SheetModal } from '../../components/ui/SheetModal';
import { ThemeProvider } from '../../ThemeContext';

const mockCompletions: ((finished: boolean) => void)[] = [];
jest.mock('../../motion', () => {
  const animate = (to: number, done?: (finished: boolean) => void) => {
    if (done) mockCompletions.push(done);
    return to;
  };
  return { glide: animate, quickGlide: animate };
});

it.each([
  ['page', PageModal],
  ['dialog', DialogCard],
  ['sheet', (p: React.ComponentProps<typeof DialogCard>) => (
    <SheetModal visible={p.visible} onClose={p.onRequestClose}>{p.children}</SheetModal>
  )],
] as const)('ignores a stale %s exit after a reopen and a second close', async (_, Component) => {
  mockCompletions.length = 0;
  const ui = (visible: boolean) => (
    <ThemeProvider><Component visible={visible} onRequestClose={() => {}}>
      <View testID="content" />
    </Component></ThemeProvider>
  );
  const { rerender } = await render(ui(true));
  await rerender(ui(false));
  const first = mockCompletions.at(-1)!;
  await rerender(ui(true));
  await rerender(ui(false));
  const second = mockCompletions.at(-1)!;
  expect(first).not.toBe(second);
  await act(() => first(true));
  expect(screen.getByTestId('content')).toBeTruthy();
  await act(() => second(true));
  expect(screen.queryByTestId('content')).toBeNull();
});

it('keeps the last sheet content until the sheet has sunk away', async () => {
  mockCompletions.length = 0;
  const ui = (name: string | null) => (
    <ThemeProvider>
      <SheetModal visible={name !== null} onClose={() => {}}>{name !== null ? <View testID={name} /> : null}</SheetModal>
    </ThemeProvider>
  );
  const { rerender } = await render(ui('one'));
  await rerender(ui('two'));
  expect(screen.getByTestId('two')).toBeTruthy();
  await rerender(ui(null));
  // Still there while it sinks, but no longer open to touches.
  expect(screen.getByTestId('two')).toBeTruthy();
  await act(() => mockCompletions.at(-1)!(true));
  expect(screen.queryByTestId('two')).toBeNull();
});
