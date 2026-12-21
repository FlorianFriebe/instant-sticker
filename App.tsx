import { useCallback, useMemo, useState } from 'react';
import { Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomNav, MAIN_TABS, type MainTab, useBottomBarLift } from './src/components/BottomNav';
import type { BottomBarOverlay } from './src/components/navMetrics';
import { CrashNoticeDialog } from './src/components/CrashNoticeDialog';
import { CreateTab } from './src/components/CreateTab';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { EditorScreen } from './src/components/EditorScreen';
import { HeaderMorph } from './src/components/HeaderMorph';
import { MAIN_HEADER_HEIGHT } from './src/components/CreateTab/MainHeader';
import { PACKS_HEADER_HEIGHT } from './src/components/PacksTab/PackListView';
import { Onboarding } from './src/components/Onboarding';
import { PackReceive } from './src/components/PackReceive';
import { useIncomingPack } from './src/components/PackReceive/useIncomingPack';
import { PacksTab } from './src/components/PacksTab';
import { newStickerSources } from './src/components/CreateTab/NewStickerSheet';
import { SettingsModal } from './src/components/Settings';
import { useWidgetTabRequests } from './src/components/useWidgetTabRequests';
import type { WidgetRequest } from './src/components/widgetRequest';
import { DialogHost, Toast } from './src/components/ui';
import { UpdateDialog } from './src/components/UpdateDialog';
import { WhatsNewDialog } from './src/components/WhatsNewDialog';
import { WhatsAppMissingDialog } from './src/components/WhatsAppMissingDialog';
import { useAppBootstrap } from './src/app/useAppBootstrap';
import { useEditorLauncher } from './src/app/useEditorLauncher';
import { usePacks } from './src/app/usePacks';
import { useDriveSync } from './src/app/useDriveSync';
import { useStickerCatch } from './src/app/useStickerCatch';
import { useUpdateCheck } from './src/app/useUpdateCheck';
import { useStableHandlers } from './src/app/useStableHandlers';
import { useWhatsNew } from './src/whatsNew/useWhatsNew';
import { TabPager, type WindowRect } from './src/motion';
import type { SelectionBarState } from './src/components/CreateTab/selectionBarLogic';
import { installJsErrorLogging } from './src/native/crashLog';
import { WaStickerBridge } from './src/native/waSticker';
import { BackLevels, useBackLayer } from './src/navigation';
import { Colors, Space } from './src/theme';
import { ThemeProvider, useTheme } from './src/ThemeContext';
import type { LoadedMedia, StickerOpenRequest } from './src/types';

installJsErrorLogging();

/** Header height of each main tab, in MAIN_TABS order (HeaderMorph). */
const HEADER_HEIGHTS = MAIN_TABS.map((tab) => (tab === 'create' ? MAIN_HEADER_HEIGHT : PACKS_HEADER_HEIGHT));

function AppContent() {
  const { colors, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<MainTab>('create');
  const navLift = useBottomBarLift();
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Gallery selection reported by CreateTab; the bottom nav morphs into its action bar while set. */
  const [gallerySelection, setGallerySelection] = useState<SelectionBarState | null>(null);
  const [packActionBar, setPackActionBar] = useState<BottomBarOverlay | null>(null);
  const [hideBottomNav, setHideBottomNav] = useState(false);
  const navSelection = activeTab === 'create' ? gallerySelection : null;
  const navActionBar = activeTab === 'packs' ? packActionBar : null;
  const bottomHidden = activeTab === 'packs' && hideBottomNav;

  const packs = usePacks();
  const { refreshPacks } = packs;
  const driveSync = useDriveSync(packs.packs, refreshPacks);
  const capture = useStickerCatch();
  const { refreshInboxAndSettings } = capture;
  const editor = useEditorLauncher(refreshInboxAndSettings);
  const { editorMedia } = editor;
  const { showOnboarding, finishOnboarding, replayOnboarding } = useAppBootstrap({
    refreshPacks,
    refreshInboxAndSettings,
    onSharedMedia: editor.openEditor,
    restoreEditor: editor.restoreEditor,
    onWatcherChanged: capture.setWatcherRunning,
  });
  /** Gear on the home and the packs tab. */
  const openSettings = () => {
    refreshInboxAndSettings();
    setSettingsOpen(true);
  };
  const update = useUpdateCheck();
  const whatsNew = useWhatsNew(showOnboarding);
  const whatsNewOpen = whatsNew.note !== null && !editorMedia;

  /** Pack (and maybe a sticker large) to open on the Packs tab: widget tap or "Zum Pack"; `at` tells repeated taps apart. */
  const [widgetSticker, setWidgetSticker] = useState<StickerOpenRequest | null>(null);
  /** Home "+" → "Neues Pack": time stamp the Packs tab reacts to with its new-pack sheet. */
  const [createPackAt, setCreatePackAt] = useState<number | null>(null);
  /** Tap on the bottom-nav tab that is already open: "Erstellen" scrolls up, "Packs" shows all packs. */
  const [reselectAt, setReselectAt] = useState<Record<MainTab, number | null>>({ create: null, packs: null });
  const openTabFromWidget = useCallback(
    (request: WidgetRequest) => {
      if (request.kind === 'sticker') {
        setWidgetSticker({
          packId: request.packId,
          fileName: request.fileName,
          at: Date.now(),
        });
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

  // Reloading the packs waits until the pages have finished sliding (TabPager onSettled).
  const selectTab = useCallback((tab: MainTab) => setActiveTab(tab), []);
  const onTabSettled = useCallback(
    (tab: MainTab) => {
      if (tab === 'packs') refreshPacks();
    },
    [refreshPacks]
  );

  // System back on the Packs tab returns to "Erstellen"; there it leaves the app.
  useBackLayer(activeTab === 'packs' && !editorMedia, () => setActiveTab('create'), BackLevels.tab);

  const incomingPack = useIncomingPack({
    onImported: async (packId, addToWhatsApp) => {
      await refreshPacks();
      setActiveTab('packs');
      if (addToWhatsApp) packs.activatePack(packId);
    },
  });

  // Both main tabs are memoised: with stable callbacks they only redraw when their own data
  // changes, not on every tab switch or state change up here.
  const createTabHandlers = useStableHandlers({
    onSelectMedia: (media: LoadedMedia, origin?: WindowRect | null) => editor.openEditor(media, null, origin ?? null),
    onToggleWatcher: capture.toggleWatcher,
    onOpenSystemPicker: editor.openSystemPicker,
    onTextSticker: editor.openTextSticker,
    onClipboardSticker: editor.openClipboard,
    onCameraSticker: editor.openCamera,
    onOpenSettings: openSettings,
    onRefreshInbox: refreshInboxAndSettings,
    onRemoveInboxItem: capture.removeInboxItem,
    onClearInbox: capture.clearInbox,
    onSelectionBar: setGallerySelection,
    onNewPack: () => {
      setCreatePackAt(Date.now());
      selectTab('packs');
    },
  });
  const packsTabHandlers = useStableHandlers({
    onRefresh: refreshPacks,
    onCreatePack: packs.createPack,
    onRenamePack: packs.renamePack,
    onDeletePack: packs.deletePack,
    onDeleteSticker: packs.deleteSticker,
    onSetPackTrayIcon: packs.setPackTrayIcon,
    onActivatePack: packs.activatePack,
    onNewSticker: editor.newStickerForPack,
    onAdjustSticker: editor.adjustSticker,
    onOpenSettings: openSettings,
    onStartSticker: (packId: string, media: Parameters<typeof editor.openEditor>[0]) => editor.openEditor(media, packId),
    onPickFiles: editor.openSystemPicker,
    onCamera: editor.openCamera,
    onTextOnly: editor.openTextSticker,
    onClipboard: editor.openClipboard,
    onGallery: () => selectTab('create'),
  });
  const stickerSources = useMemo(
    () =>
      newStickerSources({
        onPickFiles: packsTabHandlers.onPickFiles,
        onCamera: packsTabHandlers.onCamera,
        onTextOnly: packsTabHandlers.onTextOnly,
        onClipboard: packsTabHandlers.onClipboard,
        onGallery: packsTabHandlers.onGallery,
      }),
    [packsTabHandlers]
  );

  // The main view and the Packs tab draw their headers behind the status bar
  // themselves; the editor still gets the top inset from here.
  const onboarding = showOnboarding === true && !editorMedia;
  const headerUnderStatusBar = !editorMedia && !onboarding;
  const lightStatusBar = Boolean(editorMedia) || isDark || (activeTab === 'create' && !onboarding);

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
        <Onboarding onDone={finishOnboarding} onWatcherChanged={capture.setWatcherRunning} />
      ) : editorMedia ? (
        <EditorScreen
          key={editor.editorId}
          media={editorMedia}
          editorId={editor.editorId}
          restoredDraft={editor.restoredDraft}
          soundEdit={editor.soundEdit}
          savedSoundUri={editor.savedSoundUri}
          replaceFileName={editor.replaceFileName}
          packs={packs.packs}
          preferredPackId={editor.editorPackId}
          origin={editor.editorOrigin}
          onBack={editor.closeEditor}
          onHome={() => {
            editor.closeEditor();
            setActiveTab('create');
          }}
          onOpenPack={(packId) => {
            editor.closeEditor();
            setWidgetSticker({ packId, fileName: null, at: Date.now() });
            setActiveTab('packs');
            refreshPacks();
          }}
          onPacksUpdated={refreshPacks}
          onCreatePack={packs.createPack}
          onOpenWhatsApp={() => WaStickerBridge.openWhatsApp()}
          onActivatePack={packs.activatePack}
        />
      ) : (
        // Above a tablet's taskbar the tabs and the nav end where the taskbar starts.
        <View style={[styles.shell, { marginBottom: navLift }]}>
          <TabPager
            keys={MAIN_TABS}
            active={activeTab}
            onSelect={selectTab}
            onSettled={onTabSettled}
            swipeEnabled={navSelection === null && navActionBar === null && !bottomHidden}
            style={styles.body}
            renderBackdrop={(position) => <HeaderMorph position={position} heights={HEADER_HEIGHTS} />}
            renderPage={(tab, isActive) =>
              tab === 'create' ? (
                <CreateTab
                  {...createTabHandlers}
                  capturedInbox={capture.capturedInbox}
                  watcherRunning={capture.watcherRunning}
                  scrollTopRequest={reselectAt.create}
                />
              ) : (
                <PacksTab
                  onRefresh={packsTabHandlers.onRefresh}
                  onCreatePack={packsTabHandlers.onCreatePack}
                  onRenamePack={packsTabHandlers.onRenamePack}
                  onDeletePack={packsTabHandlers.onDeletePack}
                  onDeleteSticker={packsTabHandlers.onDeleteSticker}
                  onSetPackTrayIcon={packsTabHandlers.onSetPackTrayIcon}
                  onActivatePack={packsTabHandlers.onActivatePack}
                  onNewSticker={packsTabHandlers.onNewSticker}
                  onAdjustSticker={packsTabHandlers.onAdjustSticker}
                  onOpenSettings={packsTabHandlers.onOpenSettings}
                  onStartSticker={packsTabHandlers.onStartSticker}
                  active={isActive}
                  onActionBar={setPackActionBar}
                  onHideBottomNav={setHideBottomNav}
                  packs={packs.packs}
                  packsLoaded={packs.loaded}
                  openRequest={widgetSticker}
                  createPackRequest={createPackAt}
                  overviewRequest={reselectAt.packs}
                  stickerSources={stickerSources}
                />
              )
            }
            renderOverlay={(position, following) => bottomHidden ? null : (
              <BottomNav
                active={activeTab}
                pagerPosition={position}
                pagerFollowing={following}
                selection={navSelection}
                actionBar={navActionBar}
                onSelect={selectTab}
                onReselect={(tab) => setReselectAt((prev) => ({ ...prev, [tab]: Date.now() }))}
              />
            )}
          />

          {editor.clipboardNotice ? (
            <View style={styles.notice} pointerEvents="none">
              <Toast message={editor.clipboardNotice} />
            </View>
          ) : null}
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

      <WhatsAppMissingDialog visible={packs.whatsAppMissing} onClose={packs.closeWhatsAppMissing} />

      <SettingsModal
        visible={settingsOpen}
        settings={capture.overlaySettings}
        onClose={() => setSettingsOpen(false)}
        onChangeSettings={capture.changeSettings}
        onAddQuickTile={capture.addQuickTile}
        quickTileAdded={capture.quickTileAdded}
        onPacksRestored={refreshPacks}
        driveSync={driveSync}
        magnetOn={capture.watcherRunning}
        onToggleMagnet={() => void capture.toggleWatcher()}
        onReplayOnboarding={() => {
          setSettingsOpen(false);
          replayOnboarding();
        }}
        onShowWhatsNew={whatsNew.showRecent}
        updateCheck={update.manual}
        onCheckUpdate={update.checkNow}
      />

      <CrashNoticeDialog />

      {/* Every showDialog / showError of the app, in the app's own design. */}
      <DialogHost />

      <WhatsNewDialog
        items={whatsNewOpen ? (whatsNew.note?.items ?? null) : null}
        versionName={whatsNew.note?.versionName ?? null}
        onClose={whatsNew.close}
      />

      <UpdateDialog
        offer={showOnboarding === false && !whatsNewOpen ? update.offer : null}
        installedName={update.installedName}
        onDownload={update.download}
        onLater={update.later}
      />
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
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 32) + 4 : 0,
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
  notice: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    top: Space.md,
    alignItems: 'center',
  },
});
