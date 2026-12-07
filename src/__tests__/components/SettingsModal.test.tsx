/** "Einstellungen": sections render, switches report the new settings, rows call their actions. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SettingsModal } from '../../components/SettingsModal';
import { ThemeProvider } from '../../ThemeContext';
import type { OverlaySettings } from '../../types';

async function setup(settings: OverlaySettings = { autoOpenEnabled: false }) {
  const onClose = jest.fn();
  const onChangeSettings = jest.fn<(next: OverlaySettings) => void>();
  const onAddQuickTile = jest.fn();
  await render(
    <GestureHandlerRootView>
    <ThemeProvider>
      <SettingsModal
        visible
        settings={settings}
        onClose={onClose}
        onChangeSettings={onChangeSettings}
        onAddQuickTile={onAddQuickTile}
        onPacksRestored={() => {}}
      />
    </ThemeProvider>
    </GestureHandlerRootView>
  );
  return { onClose, onChangeSettings, onAddQuickTile };
}

describe('SettingsModal', () => {
  it('shows all sections', async () => {
    await setup();
    for (const label of ['DESIGN', 'STICKER-FANG', 'EDITOR', 'PACKS', 'HILFE']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText('Alle Packs sichern')).toBeTruthy();
    expect(screen.getByText('Datenschutz')).toBeTruthy();
  });

  it('closes with "Zurück"', async () => {
    const { onClose } = await setup();
    await fireEvent.press(screen.getByLabelText('Zurück'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('adds the quick tile', async () => {
    const { onAddQuickTile } = await setup();
    await fireEvent.press(screen.getByText('In Schnellstartleiste legen'));
    expect(onAddQuickTile).toHaveBeenCalledTimes(1);
  });

  it('turns "Sofort im Editor öffnen" on', async () => {
    const { onChangeSettings } = await setup({ autoOpenEnabled: false });
    const switches = screen.getAllByRole('switch');
    // Order on screen: Vibration, Sofort im Editor öffnen, Start und Ende erkennen.
    await fireEvent(switches[1]!, 'valueChange', true);
    expect(onChangeSettings).toHaveBeenCalledWith({ autoOpenEnabled: true });
  });
});
