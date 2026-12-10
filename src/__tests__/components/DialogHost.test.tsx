import { describe, expect, it } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { DialogHost } from '../../components/ui/DialogHost';
import { currentDialog, resetDialogsForTest, showDialog } from '../../components/ui/appDialog';
import { ThemeProvider } from '../../ThemeContext';

describe('DialogHost', () => {
  it('draws a requested dialog in the app design and closes on a button', async () => {
    resetDialogsForTest();
    let pressed = false;
    await render(
      <ThemeProvider>
        <DialogHost />
      </ThemeProvider>
    );
    await act(async () => {
      showDialog({
        title: 'Packs zusammenführen?',
        message: 'Alle Sticker kommen in „01“.',
        buttons: [
          {
            label: 'Zusammenführen',
            onPress: () => {
              pressed = true;
            },
          },
          { label: 'Abbrechen', kind: 'secondary' },
        ],
      });
    });
    expect(screen.getByText('Packs zusammenführen?')).toBeTruthy();
    expect(screen.getByText('Alle Sticker kommen in „01“.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Zusammenführen'));
    expect(pressed).toBe(true);
    expect(currentDialog()).toBeNull();
  });
});
