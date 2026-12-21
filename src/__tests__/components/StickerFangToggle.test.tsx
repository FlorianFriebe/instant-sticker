/** The Sticker-Magnet pill stays one accessible switch while its letters and particles animate. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StickerFangToggle } from '../../components/CreateTab/StickerFangToggle';
import { ThemeProvider } from '../../ThemeContext';

function renderPill(running: boolean, onToggle: () => void) {
  return render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <StickerFangToggle running={running} onToggle={onToggle} />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

describe('StickerFangToggle („Einsaugen“)', () => {
  it('is one switch with its state, and toggles on tap', async () => {
    const onToggle = jest.fn();
    await renderPill(false, onToggle);
    const pill = screen.getByRole('switch', { name: 'Sticker-Magnet' });
    expect(pill.props.accessibilityState.checked).toBe(false);
    await fireEvent.press(pill);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('shows the running state text and keeps the swallowed letters away from screen readers', async () => {
    await renderPill(true, () => {});
    expect(screen.getByRole('switch', { name: 'Sticker-Magnet' }).props.accessibilityState.checked).toBe(true);
    expect(screen.getByText('AN · tippen zum Stoppen')).toBeTruthy();
    // The old text is split into letters, never read out as single characters.
    expect(screen.queryByText('AUS · tippen zum Starten')).toBeNull();
  });
});
