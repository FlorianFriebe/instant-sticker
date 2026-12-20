/** "Einstellungen" (E1): quick tiles and groups on the start page, each row opens its page; pills report the new settings. */
import { describe, expect, it, jest } from '@jest/globals';
import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { settingsHomeGap, settingsHomeLayout } from '../../components/Settings/settingsSummary';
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
  it('starts with quick tiles and grouped destinations', async () => {
    await setup();
    expect(screen.queryByText('STICKER ERSTELLEN')).toBeNull();
    expect(screen.getByTestId('settings-home-viewport')).toBeTruthy();
    expect(screen.getByText('Erstellen')).toBeTruthy();
    expect(screen.getByText('Packs & App')).toBeTruthy();
    for (const row of ['Sticker-Magnet', 'Mein Stil', 'Editor', 'Packs und Sicherung', 'Aussehen und Vibration', 'Schneller zum Sticker', 'Hilfe und Info']) {
      expect(screen.getAllByText(row).length).toBeGreaterThan(0);
    }
    expect(screen.getByLabelText('Magnet aus')).toBeTruthy();
  });

  it('shows only expanded instructions and offers all devices', async () => {
    const manufacturer = jest.spyOn(WaStickerBridge, 'getManufacturer').mockResolvedValue('samsung');
    try {
      await setup();
      await fireEvent.press(screen.getByText('Schneller zum Sticker'));
      const title = await screen.findByText('App mit der Seitentaste öffnen');
      const step = 'Öffne Einstellungen → Erweiterte Funktionen → Seitentaste.';
      expect(screen.queryByText(step)).toBeNull();
      await fireEvent.press(title);
      expect(screen.getByText(step)).toBeTruthy();
      await fireEvent.press(screen.getByText('Magnet per Schnellstart-Kachel schalten'));
      expect(screen.queryByText(step)).toBeNull();
      expect(screen.getByText('Füge die Kachel Sticker-Magnet hinzu.')).toBeTruthy();
      await fireEvent.press(screen.getByText('Alle Geräte'));
      expect(screen.getByText('App mit Schnellem Tippen öffnen')).toBeTruthy();
      expect(screen.getByText('App per Doppeltipp öffnen')).toBeTruthy();
      expect(screen.queryByText('Füge die Kachel Sticker-Magnet hinzu.')).toBeNull();
    } finally {
      manufacturer.mockRestore();
    }
  });

  it('shows general tips on unknown manufacturers', async () => {
    const manufacturer = jest.spyOn(WaStickerBridge, 'getManufacturer').mockResolvedValue('unknown');
    try {
      await setup();
      await fireEvent.press(screen.getByText('Schneller zum Sticker'));
      expect(screen.getByText('Magnet per Widget schalten')).toBeTruthy();
      expect(screen.queryByText('App mit der Seitentaste öffnen')).toBeNull();
    } finally {
      manufacturer.mockRestore();
    }
  });

  it('offers manual instructions if Android settings cannot be opened', async () => {
    const manufacturer = jest.spyOn(WaStickerBridge, 'getManufacturer').mockResolvedValue('samsung');
    const intent = jest.spyOn(Linking, 'sendIntent').mockRejectedValue(new Error('Unsupported'));
    try {
      await setup();
      await fireEvent.press(screen.getByText('Schneller zum Sticker'));
      await fireEvent.press(await screen.findByText('App mit der Seitentaste öffnen'));
      await fireEvent.press(screen.getByText('Android-Einstellungen öffnen'));
      expect(await screen.findByText('Bitte öffne die Android-Einstellungen manuell und folge den Schritten oben.')).toBeTruthy();
    } finally {
      intent.mockRestore();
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
    expect(screen.getByText('Sticker-Magnet')).toBeTruthy();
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

describe('settings home layout', () => {
  it.each([[358, 650, 1], [288, 565, 1], [608, 300, 1], [608, 850, 1.3], [358, 650, 1.3]])(
    'fits all eleven actions in the regular %ix%i viewport at scale %f',
    (width, height, scale) => {
      const layout = settingsHomeLayout(width, height, scale);
      expect(layout.pages).toHaveLength(1);
      expect(layout.pages.flat().reduce((sum, unit) => sum + unit.count, 0)).toBe(11);
    },
  );

  it('paginates a short split-screen without dropping or duplicating a destination', () => {
    const layout = settingsHomeLayout(240, 200, 1.3);
    expect(layout.pages.length).toBeGreaterThan(1);
    const units = layout.pages.flat();
    expect(
      units
        .filter((unit) => unit.kind === 'quick')
        .flatMap((unit) => Array.from({ length: unit.count }, (_, i) => unit.start + i)),
    ).toEqual([0, 1, 2, 3]);
    expect(
      units
        .filter((unit) => unit.kind === 'group')
        .flatMap((unit) => Array.from({ length: unit.count }, (_, i) => unit.start + i)),
    ).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const page of layout.pages) {
      const used = page.reduce(
        (sum, unit, i) => sum + unit.height + settingsHomeGap(page[i - 1], unit, layout.showHeaders, layout.headerHeight),
        0,
      );
      expect(used + 56).toBeLessThanOrEqual(200);
    }
  });
});
