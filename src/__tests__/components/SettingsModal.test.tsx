/** "Einstellungen" (E1): quick tiles and groups on the start page, each row opens its page; pills report the new settings. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SettingsModal } from '../../components/Settings';
import { ThemeProvider } from '../../ThemeContext';
import { WaStickerBridge } from '../../native/waSticker';
import type { OverlaySettings } from '../../types';

async function setup(settings: OverlaySettings = { autoOpenEnabled: false }, connect = async () => {}) {
  const onClose = jest.fn();
  const onChangeSettings = jest.fn<(next: OverlaySettings) => void>();
  const onAddQuickTile = jest.fn();
  const onReplayOnboarding = jest.fn();
  const onShowWhatsNew = jest.fn();
  const onCheckUpdate = jest.fn();
  const onToggleMagnet = jest.fn();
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
        magnetOn={false}
        onToggleMagnet={onToggleMagnet}
        driveSync={{
          enabled: false,
          account: null,
          lastSync: 0,
          wifiOnly: false,
          busy: false,
          connecting: false,
          packCount: 0,
          setWifiOnly: async () => {},
          error: null,
          connect,
          disconnect: async () => {},
          syncNow: async () => {},
        }}
      />
    </ThemeProvider>
    </GestureHandlerRootView>
  );
  return { onClose, onChangeSettings, onAddQuickTile, onReplayOnboarding, onShowWhatsNew, onCheckUpdate, onToggleMagnet };
}

describe('SettingsModal', () => {
  it('starts with quick tiles and three groups', async () => {
    await setup();
    const order = ['STICKER ERSTELLEN', 'PACKS UND SICHERUNG', 'APP'];
    const labels = screen.getAllByText(/^[A-ZÄÖÜ -]+$/).map((n) => n.props.children as string);
    expect(labels.filter((l) => order.includes(l))).toEqual(order);
    for (const row of ['Sticker-Magnet', 'Mein Stil', 'Editor', 'Packs und Sicherung', 'Hilfe und Info']) {
      expect(screen.getAllByText(row).length).toBeGreaterThan(0);
    }
    expect(screen.getByLabelText('Magnet aus')).toBeTruthy();
  });

  it('shows the manufacturer tip and the other phone instructions', async () => {
    const manufacturer = jest.spyOn(WaStickerBridge, 'getManufacturer').mockResolvedValue('samsung');
    try {
      await setup();
      await fireEvent.press(await screen.findByText('Profi-Tipp für dein Samsung'));
      expect(screen.getByText('Seitentaste 2× drücken')).toBeTruthy();
      await fireEvent.press(screen.getByText('Andere'));
      expect(screen.getAllByText('Schnelles Tippen')).toHaveLength(2);
      expect(screen.getByText('Kachel im Schnellstart')).toBeTruthy();
    } finally {
      manufacturer.mockRestore();
    }
  });

  it('the Magnet tile switches the Sticker-Magnet', async () => {
    const { onToggleMagnet } = await setup();
    await fireEvent.press(screen.getByLabelText('Magnet aus'));
    expect(onToggleMagnet).toHaveBeenCalledTimes(1);
  });

  it('a row opens its page and "Zurück" comes back', async () => {
    const { onClose } = await setup();
    await fireEvent.press(screen.getByText('Packs und Sicherung'));
    expect(screen.getByText('Alle Packs sichern')).toBeTruthy();
    expect(screen.getByText('Speicherplatz')).toBeTruthy();
    expect(screen.getByText('Mit Google Drive verbinden')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Zurück zu den Einstellungen'));
    expect(screen.getByText('STICKER ERSTELLEN')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('replays the intro, shows the news and checks for updates', async () => {
    const { onReplayOnboarding, onShowWhatsNew, onCheckUpdate } = await setup();
    await fireEvent.press(screen.getByText('Hilfe und Info'));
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
    await fireEvent.press(screen.getByText('Sticker-Magnet'));
    await fireEvent.press(screen.getByText('In Schnellstartleiste legen'));
    expect(onAddQuickTile).toHaveBeenCalledTimes(1);
  });

  it('turns "Sofort im Editor öffnen" on', async () => {
    const { onChangeSettings } = await setup({ autoOpenEnabled: false });
    await fireEvent.press(screen.getByText('Sticker-Magnet'));
    const switches = screen.getAllByRole('switch');
    // The big Magnet card comes first, then "Sofort im Editor öffnen".
    await fireEvent.press(switches[1]!);
    expect(onChangeSettings).toHaveBeenCalledWith({ autoOpenEnabled: true });
  });

  it('the Drive page connects without waiting for the first sync', async () => {
    const connect = jest.fn(async () => {});
    await setup(undefined, connect);
    await fireEvent.press(screen.getByText('Packs und Sicherung'));
    await fireEvent.press(screen.getByText('Mit Google Drive verbinden'));
    expect(connect).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Nur im WLAN')).toBeTruthy();
  });
});
