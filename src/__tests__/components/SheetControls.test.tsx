/** Verifies sheet bounds and touch targets in the keyboard toolbar. */
import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { TextEditBar } from '../../components/EditorScreen/text/TextEditBar';
import { DEFAULT_TEXT_STYLE, SWATCH_COLORS } from '../../components/EditorScreen/editorOptions';
import { SheetLayout, Space } from '../../theme';
import { ThemeProvider } from '../../ThemeContext';

it('centres a handleless export sheet and keeps the standard spacing', async () => {
  await render(
    <ThemeProvider>
      <BottomSheet><View testID="content" /></BottomSheet>
    </ThemeProvider>
  );
  expect(StyleSheet.flatten(screen.getByTestId('content').parent?.props.style)).toMatchObject({
    width: '100%', maxWidth: SheetLayout.maxWidth, alignSelf: 'center',
    gap: Space.md, paddingHorizontal: Space.lg, paddingBottom: Space.xl,
  });
  expect(screen.queryByLabelText('Schließen')).toBeNull();
});

it('gives each quick colour a separate 48 dp button', async () => {
  const change = jest.fn();
  await render(
    <ThemeProvider>
      <GestureHandlerRootView>
        <TextEditBar number={1} value="" onChangeText={jest.fn()} textStyle={DEFAULT_TEXT_STYLE}
          onChangeTextStyle={change} onDone={jest.fn()} />
      </GestureHandlerRootView>
    </ThemeProvider>
  );
  for (const { label, hex } of SWATCH_COLORS) {
    const button = screen.getByLabelText(`Textfarbe ${label}`);
    expect(StyleSheet.flatten(button.props.style)).toMatchObject({ width: 48, height: 48 });
    await fireEvent.press(button);
    expect(change).toHaveBeenLastCalledWith({ color: hex });
  }
});
