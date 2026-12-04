import { useCallback, useState } from 'react';
import { Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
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
import { TabHeaderBackdrop } from './src/components/TabHeaderBackdrop';
import { useWidgetTabRequests } from './src/components/useWidgetTabRequests';
import type { WidgetRequest } from './src/components/widgetRequest';
import { WhatsAppMissingDialog } from './src/components/WhatsAppMissingDialog';
import { useAppBootstrap } from './src/app/useAppBootstrap';
import { useEditorLauncher } from './src/app/useEditorLauncher';
import { usePacks } from './src/app/usePacks';
import { useStickerCatch } from './src/app/useStickerCatch';
import { TabContent, useTabDirection } from './src/motion';
import { installJsErrorLogging } from './src/native/crashLog';
import { WaStickerBridge } from './src/native/waSticker';
import { BackLevels, useBackLayer } from './src/navigation';
import { Colors } from './src/theme';
import { ThemeProvider, useTheme } from './src/ThemeContext';
import type { StickerOpenRequest } from './src/types';

installJsErrorLogging();

function AppContent() {
  const { colors, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<MainTab>('create');
  const tabDirection = useTabDirection(MAIN_TABS, activeTab);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const packs = usePacks();
  const { refreshPacks } = packs;
  const capture = useStickerCatch();
  const { refreshInboxAndSettings } = capture;
  const editor = useEditorLauncher(refreshInboxAndSettings);
  const { editorMedia } = editor;
  const { showOnboarding, finishOnboarding } = useAppBootstrap({
    refreshPacks,
    refreshInboxAndSettings,
    onSharedMedia: editor.openEditor,
    onWatcherChanged: capture.setWatcherRunning,
  });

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
      if (addToWhatsApp) packs.activatePack(packId);
    },
  });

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
          onDone={finishOnboarding}
          onWatcherChanged={capture.setWatcherRunning}
        />
      ) : editorMedia ? (
        <EditorScreen
          key={editorMedia.uri}
          media={editorMedia}
          packs={packs.packs}
          preferredPackId={editor.editorPackId}
          onBack={editor.closeEditor}
          onHome={() => {
            editor.closeEditor();
            setActiveTab('create');
          }}
          onPacksUpdated={refreshPacks}
          onCreatePack={packs.createPack}
          onOpenWhatsApp={() => WaStickerBridge.openWhatsApp()}
          onActivatePack={packs.activatePack}
        />
      ) : (
        <View style={styles.shell}>
          <TabHeaderBackdrop active={activeTab} />
          <TabContent tabKey={activeTab} direction={tabDirection} style={styles.body}>
            {activeTab === 'create' ? (
              <CreateTab
                capturedInbox={capture.capturedInbox}
                watcherRunning={capture.watcherRunning}
                onSelectMedia={(m) => editor.openEditor(m)}
                onToggleWatcher={capture.toggleWatcher}
                onOpenSystemPicker={editor.openSystemPicker}
                onOpenSettings={() => {
                  refreshInboxAndSettings();
                  setSettingsOpen(true);
                }}
                onRefreshInbox={refreshInboxAndSettings}
                onRemoveInboxItem={capture.removeInboxItem}
                onClearInbox={capture.clearInbox}
              />
            ) : (
              <PacksTab
                packs={packs.packs}
                onRefresh={refreshPacks}
                onCreatePack={packs.createPack}
                onRenamePack={packs.renamePack}
                onDeletePack={packs.deletePack}
                onDeleteSticker={packs.deleteSticker}
                onSetPackTrayIcon={packs.setPackTrayIcon}
                onActivatePack={packs.activatePack}
                onNewSticker={editor.newStickerForPack}
                onAdjustSticker={editor.adjustSticker}
                openRequest={widgetSticker}
                onStartSticker={(packId, media) => editor.openEditor(media, packId)}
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
        visible={packs.whatsAppMissing}
        onClose={packs.closeWhatsAppMissing}
      />

      <SettingsModal
        visible={settingsOpen}
        settings={capture.overlaySettings}
        onClose={() => setSettingsOpen(false)}
        onChangeSettings={capture.changeSettings}
        onAddQuickTile={capture.addQuickTile}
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
