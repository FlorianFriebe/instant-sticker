/** The shared text field: counter, and the frame that shows where one is typing. */
import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { TextField } from '../../components/ui';
import { ThemeProvider } from '../../ThemeContext';

it('counts the letters and passes on what is typed', async () => {
  const onChangeText = jest.fn();
  await render(
    <ThemeProvider><TextField value="Katzen" onChangeText={onChangeText} maxLength={32} counter /></ThemeProvider>
  );
  expect(screen.getByText('6 / 32')).toBeTruthy();
  await fireEvent.changeText(screen.getByDisplayValue('Katzen'), 'Hunde');
  expect(onChangeText).toHaveBeenCalledWith('Hunde');
});

it('keeps the caller’s focus and blur handlers', async () => {
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  await render(<ThemeProvider><TextField value="" placeholder="Name" onFocus={onFocus} onBlur={onBlur} /></ThemeProvider>);
  await fireEvent(screen.getByPlaceholderText('Name'), 'focus');
  await fireEvent(screen.getByPlaceholderText('Name'), 'blur');
  expect(onFocus).toHaveBeenCalledTimes(1);
  expect(onBlur).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/\//)).toBeNull();
});
