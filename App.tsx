import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomNav, MAIN_TABS, type MainTab } from './src/components/BottomNav';
import { CrashNoticeDialog } from './src/components/CrashNoticeDialog';
import { CreateTab } from './src/components/CreateTab';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { EditorScreen } from './src/components/EditorScreen';
import { Onboarding } from './src/components/Onboarding';
import { PackReceive } from './src/components/PackReceive';
import { useIncomingPack } from './src/components/PackReceive/useIncomingPack';
import { PacksTab } from './src/components/PacksTab';
import { SettingsModal } from './src/components/SettingsModal';
import { useWidgetTabRequests } from './src/components/useWidgetTabRequests';
import type { WidgetRequest } from './src/components/widgetRequest';
import { WhatsAppMissingDialog } from './src/components/WhatsAppMissingDialog';
import { loadHapticsSetting, TabContent, useTabDirection } from './src/motion';
import { errorMessage } from './src/errorMessage';
import { installJsErrorLogging, logHandledError } from './src/native/crashLog';
import { WaStickerBridge, waStickerEmitter } from './src/native/waSticker';
import { BackLevels, useBackLayer } from './src/navigation';
import { Colors } from './src/theme';
import { ThemeProvider, useTheme } from './src/ThemeContext';
import type {
  LoadedMedia,
  OverlaySettings,
  StickerItemInfo,
  StickerOpenRequest,
  StickerPackInfo,
} from './src/types';

installJsErrorLogging();

function AppContent() {
  const { colors, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<MainTab>('create');
  const [editorMedia, setEditorMedia] = useState<LoadedMedia | null>(null);
  const tabDirection = useTabDirection(MAIN_TABS, activeTab);
  /** Target pack when a sticker is started from a pack's "+ Neu" tile. */
  const [editorPackId, setEditorPackId] = useState<string | null>(null);

  const [packs, setPacks] = useState<StickerPackInfo[]>([]);
  const [capturedInbox, setCapturedInbox] = useState<LoadedMedia[]>([]);
  const [watcherRunning, setWatcherRunning] = useState(false);
  const [overlaySettings, setOverlaySettings] = useState<OverlaySettings>({
    autoOpenEnabled: false,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [whatsAppMissing, setWhatsAppMissing] = useState(false);
  /** Null until the saved flag is read, so the intro never flashes for returning users. */
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);

  const refreshPacks = useCallback(async () => {
    try {
      const list = await WaStickerBridge.getPacks();
      setPacks(list);
    } catch (e) {
      // Outside Android the bridge throws on purpose; on a phone tell the person.
      if (Platform.OS !== 'android') return;
      logHandledError('Packs laden', e);
      Alert.alert('Packs konnten nicht geladen werden', 'Deine Sticker sind noch da. Zieh die Liste nach unten, um es nochmal zu versuchen.');
    }
  }, []);

  const refreshInboxAndSettings = useCallback(async () => {
    try {
      const [inbox, settings, running] = await Promise.all([
        WaStickerBridge.getCapturedInbox(),
        WaStickerBridge.getOverlaySettings(),
        WaStickerBridge.isWatcherRunning(),
      ]);
      setCapturedInbox(inbox);
      setOverlaySettings(settings);
      setWatcherRunning(running);
    } catch (e) {
      // ignore outside Android runtime
      logHandledError('Inbox und Einstellungen laden', e);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      loadHapticsSetting();
      WaStickerBridge.isOnboardingDone()
        .then((done) => mounted && setShowOnboarding(!done))
        .catch(() => mounted && setShowOnboarding(false));
      await Promise.all([refreshPacks(), refreshInboxAndSettings()]);
      try {
        const shared = await WaStickerBridge.getInitialSharedMedia();
        if (shared && mounted) {
          setEditorMedia(shared);
          await WaStickerBridge.clearSharedMedia();
        }
      } catch (e) {
        logHandledError('Geteiltes Bild öffnen', e);
      }
    };

    bootstrap();

    const shareSub = waStickerEmitter?.addListener(
      'onSharedMedia',
      (raw: unknown) => {
        const incoming = raw as LoadedMedia | null;
        if (incoming?.uri) {
          setEditorMedia(incoming);
          WaStickerBridge.clearSharedMedia().catch(() => {});
        }
      }
    );

    const watcherSub = waStickerEmitter?.addListener(
      'onWatcherStateChanged',
      (running: unknown) => {
        setWatcherRunning(Boolean(running));
        refreshInboxAndSettings();
      }
    );

    // Refresh packs, inbox & settings whenever returning from TikTok / WhatsApp!
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshPacks();
        refreshInboxAndSettings();
      }
    });

    return () => {
      mounted = false;
      shareSub?.remove();
      watcherSub?.remove();
      appStateSub.remove();
    };
  }, [refreshPacks, refreshInboxAndSettings]);

  /** Sticker a widget asked to show large; `at` tells repeated taps apart. */
  const [widgetSticker, setWidgetSticker] = useState<StickerOpenRequest | null>(null);
  const openTabFromWidget = useCallback(
    (request: WidgetRequest) => {
      if (request.kind === 'sticker') {
        setWidgetSticker({ packId: request.packId, fileName: request.fileName, at: Date.now() });
        setActiveTab('packs');
        refreshPacks();
        return;
      }
      setActiveTab(request.tab);
      if (request.tab === 'packs') refreshPacks();
    },
    [refreshPacks]
  );
  useWidgetTabRequests(openTabFromWidget);

  // System back on the Packs tab returns to "Erstellen"; there it leaves the app.
  useBackLayer(activeTab === 'packs' && !editorMedia, () => setActiveTab('create'), BackLevels.tab);

  const incomingPack = useIncomingPack({
    onImported: async (packId, addToWhatsApp) => {
      await refreshPacks();
      setActiveTab('packs');
      if (addToWhatsApp) handleActivatePack(packId);
    },
  });

  const handleOpenSystemPicker = async () => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) setEditorMedia(picked);
    } catch (err: unknown) {
      Alert.alert('Auswahl fehlgeschlagen', errorMessage(err));
    }
  };

  const handleNewStickerForPack = async (packId: string) => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) {
        setEditorPackId(packId);
        setEditorMedia(picked);
      }
    } catch (err: unknown) {
      Alert.alert('Auswahl fehlgeschlagen', errorMessage(err));
    }
  };

  /** "Anpassen": opens a pack sticker in the editor; saving adds the new version to the pack. */
  const handleAdjustSticker = async (packId: string, sticker: StickerItemInfo) => {
    try {
      const media = await WaStickerBridge.inspectMedia(sticker.fileUri);
      setEditorPackId(packId);
      setEditorMedia(media);
    } catch (err: unknown) {
      Alert.alert('Öffnen fehlgeschlagen', errorMessage(err));
    }
  };

  const closeEditor = () => {
    setEditorMedia(null);
    setEditorPackId(null);
    refreshInboxAndSettings();
  };

  const handleToggleWatcher = async () => {
    try {
      const next = !watcherRunning;
      const actual = await WaStickerBridge.setWatcherRunning(next);
      setWatcherRunning(actual);
    } catch (err: unknown) {
      Alert.alert('Sticker-Fang', errorMessage(err));
    }
  };

  const handleAddQuickTile = async () => {
    try {
      const status = await WaStickerBridge.requestAddQuickTile();
      if (status === 'added') {
        Alert.alert(
          'Kachel hinzugefügt',
          '„Sticker-Fang“ ist jetzt in deiner Samsung-Schnellstartleiste.'
        );
      } else if (status === 'already_added') {
        Alert.alert(
          'Bereits vorhanden',
          'Die Kachel „Sticker-Fang“ ist schon in deiner Schnellstartleiste.'
        );
      }
    } catch (err: unknown) {
      Alert.alert('Kachel-Fehler', errorMessage(err));
    }
  };

  const handleChangeSettings = async (next: OverlaySettings) => {
    setOverlaySettings(next);
    await WaStickerBridge.updateOverlaySettings(next);
  };

  const handleCreatePack = async (name: string, animated: boolean) => {
    try {
      const updated = await WaStickerBridge.createPack(name, animated);
      setPacks(updated);
    } catch (err: unknown) {
      Alert.alert('Fehler', errorMessage(err));
    }
  };

  const handleRenamePack = async (packId: string, newName: string) => {
    try {
      const updated = await WaStickerBridge.renamePack(packId, newName);
      setPacks(updated);
    } catch (err: unknown) {
      Alert.alert('Fehler', errorMessage(err));
    }
  };

  const handleDeletePack = async (packId: string) => {
    try {
      const updated = await WaStickerBridge.deletePack(packId);
      setPacks(updated);
    } catch (err: unknown) {
      Alert.alert('Fehler', errorMessage(err));
    }
  };

  const handleDeleteSticker = async (packId: string, fileName: string) => {
    try {
      const updated = await WaStickerBridge.deleteSticker(packId, fileName);
      setPacks(updated);
    } catch (err: unknown) {
      Alert.alert('Fehler', errorMessage(err));
    }
  };

  const handleSetPackTrayIcon = async (packId: string, fileName: string) => {
    try {
      const updated = await WaStickerBridge.setPackTrayIcon(packId, fileName);
      setPacks(updated);
    } catch (err: unknown) {
      Alert.alert('Fehler', errorMessage(err));
    }
  };

  /** Opens WhatsApp's "add pack" dialog; true once WhatsApp confirms. */
  const handleActivatePack = async (packId: string): Promise<boolean> => {
    try {
      const added = await WaStickerBridge.activatePackInWhatsApp(packId);
      await refreshPacks();
      return added;
    } catch (err: unknown) {
      if (!(await WaStickerBridge.isWhatsAppInstalled())) {
        setWhatsAppMissing(true);
      } else {
        Alert.alert('WhatsApp', err instanceof Error && err.message ? err.message : 'Das Pack konnte nicht hinzugefügt werden.');
      }
      return false;
    }
  };

  // The main view and the Packs tab draw their headers behind the status bar
  // themselves; the editor still gets the top inset from here.
  const onboarding = showOnboarding === true && !editorMedia;
  const headerUnderStatusBar = !editorMedia && !onboarding;
  const lightStatusBar =
    Boolean(editorMedia) || isDark || (activeTab === 'create' && !onboarding);

  return (
    <SafeAreaView
      style={[
        styles.safe,
        { backgroundColor: editorMedia ? Colors.bg : colors.bg },
        headerUnderStatusBar && styles.safeNoInset,
      ]}
    >
      <StatusBar barStyle={lightStatusBar ? 'light-content' : 'dark-content'} />

      {showOnboarding === null && !editorMedia ? null : onboarding ? (
        <Onboarding
          onDone={() => setShowOnboarding(false)}
          onWatcherChanged={setWatcherRunning}
        />
      ) : editorMedia ? (
        <EditorScreen
          key={editorMedia.uri}
          media={editorMedia}
          packs={packs}
          preferredPackId={editorPackId}
          onBack={closeEditor}
          onHome={() => {
            closeEditor();
            setActiveTab('create');
          }}
          onPacksUpdated={refreshPacks}
          onCreatePack={handleCreatePack}
          onOpenWhatsApp={() => WaStickerBridge.openWhatsApp()}
          onActivatePack={handleActivatePack}
        />
      ) : (
        <View style={styles.shell}>
          <TabContent tabKey={activeTab} direction={tabDirection} style={styles.body}>
            {activeTab === 'create' ? (
              <CreateTab
                capturedInbox={capturedInbox}
                watcherRunning={watcherRunning}
                onSelectMedia={(m) => setEditorMedia(m)}
                onToggleWatcher={handleToggleWatcher}
                onOpenSystemPicker={handleOpenSystemPicker}
                onOpenSettings={() => {
                  refreshInboxAndSettings();
                  setSettingsOpen(true);
                }}
                onRefreshInbox={refreshInboxAndSettings}
                onRemoveInboxItem={async (uri) => {
                  await WaStickerBridge.removeCapturedItem(uri);
                  await refreshInboxAndSettings();
                }}
                onClearInbox={async () => {
                  await WaStickerBridge.clearCapturedInbox();
                  await refreshInboxAndSettings();
                }}
              />
            ) : (
              <PacksTab
                packs={packs}
                onRefresh={refreshPacks}
                onCreatePack={handleCreatePack}
                onRenamePack={handleRenamePack}
                onDeletePack={handleDeletePack}
                onDeleteSticker={handleDeleteSticker}
                onSetPackTrayIcon={handleSetPackTrayIcon}
                onActivatePack={handleActivatePack}
                onNewSticker={handleNewStickerForPack}
                onAdjustSticker={handleAdjustSticker}
                openRequest={widgetSticker}
                onStartSticker={(packId, media) => {
                  setEditorPackId(packId);
                  setEditorMedia(media);
                }}
              />
            )}
          </TabContent>

          <BottomNav
            active={activeTab}
            onSelect={(tab) => {
              setActiveTab(tab);
              if (tab === 'packs') refreshPacks();
            }}
          />
        </View>
      )}

      {incomingPack.incoming && (
        <PackReceive
          pack={incomingPack.incoming}
          busy={incomingPack.busy}
          onAccept={incomingPack.accept}
          onClose={incomingPack.discard}
        />
      )}

      <WhatsAppMissingDialog
        visible={whatsAppMissing}
        onClose={() => setWhatsAppMissing(false)}
      />

      <SettingsModal
        visible={settingsOpen}
        settings={overlaySettings}
        onClose={() => setSettingsOpen(false)}
        onChangeSettings={handleChangeSettings}
        onAddQuickTile={handleAddQuickTile}
        onPacksRestored={refreshPacks}
      />

      <CrashNoticeDialog />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ErrorBoundary>
            <AppContent />
          </ErrorBoundary>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
    paddingTop:
      Platform.OS === 'android' ? (StatusBar.currentHeight ?? 32) + 4 : 0,
  },
  safeNoInset: {
    paddingTop: 0,
  },
  shell: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
});
