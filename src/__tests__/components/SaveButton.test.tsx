/** Saving must start from the user's action, even when visual motion is interrupted. */
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SaveButton } from '../../components/PreviewExportModal/SaveButton';
import { ThemeProvider } from '../../ThemeContext';

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  // A real animation completes asynchronously, and may be canceled.
  withTiming: (to: number) => to,
}));

it('starts saving immediately without waiting for the morph callback', async () => {
  let finish: () => void = () => {};
  const save = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  const { rerender } = await render(
    <ThemeProvider><SaveButton busy={false} onSave={save} /></ThemeProvider>,
  );
  await fireEvent.press(screen.getByLabelText('Sticker speichern'));
  expect(save).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByLabelText('Sticker speichern'));
  expect(save).toHaveBeenCalledTimes(1);
  await rerender(<ThemeProvider><SaveButton busy onSave={save} /></ThemeProvider>);
  await act(async () => finish());
});
