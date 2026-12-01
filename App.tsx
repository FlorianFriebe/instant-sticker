import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PlusSquare, Stack } from 'phosphor-react-native';
import { CreateTab } from './src/components/CreateTab';
import { EditorScreen } from './src/components/EditorScreen';
import { PacksTab } from './src/components/PacksTab';
import { SettingsModal } from './src/components/SettingsModal';
import { WaStickerBridge, waStickerEmitter } from './src/native/waSticker';
import { Colors, Radii, Space, FontSize, FontWeight } from './src/theme';
import { ThemeProvider } from './src/ThemeContext';
import type {
  LoadedMedia,
  OverlaySettings,
  StickerPackInfo,
} from './src/types';

type MainTab = 'create' | 'packs';

function AppContent() {
  const [activeTab, setActiveTab] = useState<MainTab>('create');
  const [editorMedia, setEditorMedia] = useState<LoadedMedia | null>(null);

  const [packs, setPacks] = useState<StickerPackInfo[]>([]);
  const [capturedInbox, setCapturedInbox] = useState<LoadedMedia[]>([]);
  const [watcherRunning, setWatcherRunning] = useState(false);
  const [overlaySettings, setOverlaySettings] = useState<OverlaySettings>({
    autoOpenEnabled: false,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const refreshPacks = useCallback(async () => {
    try {
      const list = await WaStickerBridge.getPacks();
      setPacks(list);
    } catch {
      // ignore outside Android runtime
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
    } catch {
      // ignore outside Android runtime
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      await Promise.all([refreshPacks(), refreshInboxAndSettings()]);
      try {
        const shared = await WaStickerBridge.getInitialSharedMedia();
        if (shared && mounted) {
          setEditorMedia(shared);
          await WaStickerBridge.clearSharedMedia();
        }
      } catch {
        // ignore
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

  const handleOpenSystemPicker = async () => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) setEditorMedia(picked);
    } catch (err: any) {
      Alert.alert('Auswahl fehlgeschlagen', err?.message ?? String(err));
    }
  };

  const handleToggleWatcher = async () => {
    try {
      const next = !watcherRunning;
      const actual = await WaStickerBridge.setWatcherRunning(next);
      setWatcherRunning(actual);
    } catch (err: any) {
      Alert.alert('Sticker-Fang', err?.message ?? String(err));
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
    } catch (err: any) {
      Alert.alert('Kachel-Fehler', err?.message ?? String(err));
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
    } catch (err: any) {
      Alert.alert('Fehler', err?.message ?? String(err));
    }
  };

  const handleRenamePack = async (packId: string, newName: string) => {
    try {
      const updated = await WaStickerBridge.renamePack(packId, newName);
      setPacks(updated);
    } catch (err: any) {
      Alert.alert('Fehler', err?.message ?? String(err));
    }
  };

  const handleDeletePack = async (packId: string) => {
    try {
      const updated = await WaStickerBridge.deletePack(packId);
      setPacks(updated);
    } catch (err: any) {
      Alert.alert('Fehler', err?.message ?? String(err));
    }
  };

  const handleDeleteSticker = async (packId: string, fileName: string) => {
    try {
      const updated = await WaStickerBridge.deleteSticker(packId, fileName);
      setPacks(updated);
    } catch (err: any) {
      Alert.alert('Fehler', err?.message ?? String(err));
    }
  };

  const handleSetPackTrayIcon = async (packId: string, fileName: string) => {
    try {
      const updated = await WaStickerBridge.setPackTrayIcon(packId, fileName);
      setPacks(updated);
    } catch (err: any) {
      Alert.alert('Fehler', err?.message ?? String(err));
    }
  };

  const handleActivatePack = async (packId: string) => {
    try {
      await WaStickerBridge.activatePackInWhatsApp(packId);
      await refreshPacks();
    } catch (err: any) {
      Alert.alert(
        'WhatsApp nicht gefunden',
        err?.message ?? 'Stelle sicher, dass WhatsApp installiert ist.'
      );
    }
  };

  const totalStickers = packs.reduce((sum, p) => sum + p.realStickerCount, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />

      {editorMedia ? (
        <EditorScreen
          key={editorMedia.uri}
          media={editorMedia}
          packs={packs}
          onBack={() => {
            setEditorMedia(null);
            refreshInboxAndSettings();
          }}
          onPacksUpdated={refreshPacks}
          onCreatePack={handleCreatePack}
          onOpenWhatsApp={() => WaStickerBridge.openWhatsApp()}
        />
      ) : (
        <View style={styles.shell}>
          <View style={styles.body}>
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
                onOpenWhatsApp={() => WaStickerBridge.openWhatsApp()}
              />
            )}
          </View>

          {/* Clean Figma-Style 2-Tab Bottom Navigation */}
          <View style={styles.bottomNav}>
            <Pressable
              onPress={() => setActiveTab('create')}
              style={[
                styles.navItem,
                activeTab === 'create' && styles.navItemActive,
              ]}
            >
              <PlusSquare
                size={21}
                color={
                  activeTab === 'create' ? Colors.accent : Colors.textSecondary
                }
                weight={activeTab === 'create' ? 'fill' : 'regular'}
              />
              <Text
                style={[
                  styles.navLabel,
                  activeTab === 'create' && styles.navLabelActive,
                ]}
              >
                Erstellen
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setActiveTab('packs');
                refreshPacks();
              }}
              style={[
                styles.navItem,
                activeTab === 'packs' && styles.navItemActive,
              ]}
            >
              <Stack
                size={21}
                color={
                  activeTab === 'packs' ? Colors.accent : Colors.textSecondary
                }
                weight={activeTab === 'packs' ? 'fill' : 'regular'}
              />
              <Text
                style={[
                  styles.navLabel,
                  activeTab === 'packs' && styles.navLabelActive,
                ]}
              >
                Packs ({totalStickers})
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <SettingsModal
        visible={settingsOpen}
        settings={overlaySettings}
        onClose={() => setSettingsOpen(false)}
        onChangeSettings={handleChangeSettings}
        onAddQuickTile={handleAddQuickTile}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg,
    paddingTop:
      Platform.OS === 'android' ? (StatusBar.currentHeight ?? 32) + 4 : 0,
  },
  shell: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Platform.OS === 'android' ? 24 : 12,
    gap: Space.md,
  },
  navItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    paddingVertical: 10,
    borderRadius: Radii.md,
  },
  navItemActive: {
    backgroundColor: Colors.elevated,
  },
  navLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.semibold,
  },
  navLabelActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
});
