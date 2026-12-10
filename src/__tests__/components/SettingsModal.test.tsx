/** "Einstellungen": sections render, switches report the new settings, rows call their actions. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SettingsModal } from '../../components/Settings';
import { ThemeProvider } from '../../ThemeContext';
import type { OverlaySettings } from '../../types';

async function setup(settings: OverlaySettings = { autoOpenEnabled: false }) {
  const onClose = jest.fn();
  const onChangeSettings = jest.fn<(next: OverlaySettings) => void>();
  const onAddQuickTile = jest.fn();
  const onReplayOnboarding = jest.fn();
  const onShowWhatsNew = jest.fn();
  const onCheckUpdate = jest.fn();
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
        onReplayOnboarding={onReplayOnboarding}
        onShowWhatsNew={onShowWhatsNew}
        updateCheck={null}
        onCheckUpdate={onCheckUpdate}
        driveSync={{
          enabled: false,
          account: null,
          lastSync: 0,
          busy: false,
          error: null,
          connect: async () => {},
          disconnect: async () => {},
          syncNow: async () => {},
        }}
      />
    </ThemeProvider>
    </GestureHandlerRootView>
  );
  return { onClose, onChangeSettings, onAddQuickTile, onReplayOnboarding, onShowWhatsNew, onCheckUpdate };
}

describe('SettingsModal', () => {
  it('shows all sections, Sticker-Magnet first', async () => {
    await setup();
    const order = ['STICKER-FANG', 'PACKS', 'EDITOR', 'DESIGN', 'HILFE', 'ÜBER DIE APP'];
    const labels = screen.getAllByText(/^[A-ZÄÖÜ -]+$/).map((n) => n.props.children as string);
    expect(labels.filter((l) => order.includes(l))).toEqual(order);
    for (const row of ['Dein Name', 'Alle Packs sichern', 'Speicherplatz', 'Mein Stil', 'Anleitung', 'Datenschutz', 'Version']) {
      expect(screen.getAllByText(row).length).toBeGreaterThan(0);
    }
  });

  it('replays the intro, shows the news and checks for updates', async () => {
    const { onReplayOnboarding, onShowWhatsNew, onCheckUpdate } = await setup();
    await fireEvent.press(screen.getByText('Einführung ansehen'));
    await fireEvent.press(screen.getByText('Neuigkeiten'));
    await fireEvent.press(screen.getByText('Nach Update suchen'));
    expect(onReplayOnboarding).toHaveBeenCalledTimes(1);
    expect(onShowWhatsNew).toHaveBeenCalledTimes(1);
    expect(onCheckUpdate).toHaveBeenCalledTimes(1);
  });

  it('opens "Mein Stil" without a sticker', async () => {
    await setup();
    await fireEvent.press(screen.getByText('Mein Stil'));
    expect(screen.getByText('Speichern')).toBeTruthy();
    expect(screen.queryByText('Vom Sticker übernehmen')).toBeNull();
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
    // Sticker-Magnet comes first: "Sofort im Editor öffnen" is the first switch.
    await fireEvent(switches[0]!, 'valueChange', true);
    expect(onChangeSettings).toHaveBeenCalledWith({ autoOpenEnabled: true });
  });
});
