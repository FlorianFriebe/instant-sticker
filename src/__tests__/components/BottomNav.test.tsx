/** Bottom nav: a tap on another tab switches, a tap on the open tab asks for its start view. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomNav, type MainTab } from '../../components/BottomNav';
import { ThemeProvider } from '../../ThemeContext';

async function setup() {
  const onSelect = jest.fn<(tab: MainTab) => void>();
  const onReselect = jest.fn<(tab: MainTab) => void>();
  await render(
    <GestureHandlerRootView>
      <ThemeProvider>
        <BottomNav active="packs" onSelect={onSelect} onReselect={onReselect} />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
  return { onSelect, onReselect };
}

describe('BottomNav', () => {
  it('switches to another tab', async () => {
    const { onSelect, onReselect } = await setup();
    await fireEvent.press(screen.getByText('Erstellen'));
    expect(onSelect).toHaveBeenCalledWith('create');
    expect(onReselect).not.toHaveBeenCalled();
  });

  it('reports a tap on the open tab', async () => {
    const { onSelect, onReselect } = await setup();
    await fireEvent.press(screen.getByText('Packs'));
    expect(onReselect).toHaveBeenCalledWith('packs');
    expect(onSelect).not.toHaveBeenCalled();
  });
});
