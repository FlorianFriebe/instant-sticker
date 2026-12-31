import { useMemo, useState } from 'react';
import { Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BOTTOM_NAV_SPACE, BottomNav, MAIN_TABS, useBottomBarLift } from './src/components/BottomNav';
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
import { undoOverlay } from './src/components/PacksTab/UndoBar';
import { newStickerSources } from './src/components/CreateTab/NewStickerSheet';
import { SettingsModal } from './src/components/Settings';
import { useWidgetTabRequests } from './src/components/useWidgetTabRequests';
import { DialogHost, Toast } from './src/components/ui';
import { UpdateDialog } from './src/components/UpdateDialog';
import { WhatsNewDialog } from './src/components/WhatsNewDialog';
import { WhatsAppMissingDialog } from './src/components/WhatsAppMissingDialog';
import { useAppBootstrap } from './src/app/useAppBootstrap';
import { useEditorCover } from './src/app/useEditorCover';
import { useEditorLauncher } from './src/app/useEditorLauncher';
import { useMainTabs } from './src/app/useMainTabs';
import { usePackArrival } from './src/app/usePackArrival';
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
import { Space } from './src/theme';
import { ThemeProvider, useTheme, useThemeLoaded } from './src/ThemeContext';
import type { LoadedMedia } from './src/types';

installJsErrorLogging();

/** Header height of each main tab, in MAIN_TABS order (HeaderMorph). */
const HEADER_HEIGHTS = MAIN_TABS.map((tab) => (tab === 'create' ? MAIN_HEADER_HEIGHT : PACKS_HEADER_HEIGHT));

function AppContent() {
  const { colors, isDark, darkHeader } = useTheme();
  const themeLoaded = useThemeLoaded();
  const navLift = useBottomBarLift();
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** Gallery selection reported by CreateTab; the bottom nav morphs into its action bar while set. */
  const [gallerySelection, setGallerySelection] = useState<SelectionBarState | null>(null);
  const [packActionBar, setPackActionBar] = useState<BottomBarOverlay | null>(null);
  const [hideBottomNav, setHideBottomNav] = useState(false);
  const packs = usePacks();
  const { refreshPacks } = packs;
  const tabs = useMainTabs(refreshPacks);
  const { activeTab, requests, selectTab } = tabs;
  const navSelection = activeTab === 'create' ? gallerySelection : null;
  const bottomHidden = activeTab === 'packs' && hideBottomNav;
  const driveSync = useDriveSync(packs.packs, refreshPacks);
  const capture = useStickerCatch();
  const { refreshInboxAndSettings, inboxClear } = capture;
  // "Leeren" of the captures offers "Rückgängig" in the bottom bar, like deleted stickers do.
  const clearedBar = inboxClear.pending
    ? undoOverlay(`undo-inbox-${inboxClear.pending.startedAt}`, {
        message: 'Aufnahmen geleert',
        onUndo: inboxClear.undo,
        onDismiss: () => void inboxClear.commit(),
      })
    : null;
  const createBar = navSelection === null ? clearedBar : null;
  const navActionBar = activeTab === 'packs' ? packActionBar : createBar;
  const editor = useEditorLauncher(refreshInboxAndSettings);
  const { editorMedia } = editor;
  const { arrival, shellRef, ...toPack } = usePackArrival({
    activeTab,
    openPack: tabs.openPack,
    resetTo: tabs.resetTo,
    closeEditor: editor.closeEditor,
    refreshPacks,
  });
  const { showOnboarding, finishOnboarding, replayOnboarding } = useAppBootstrap({
    refreshPacks,
    refreshInboxAndSettings,
    onSharedMedia: (media) => void editor.receiveMedia(media),
    restoreEditor: editor.restoreEditor,
    onWatcherChanged: capture.setWatcherRunning,
  });
  const cover = useEditorCover(editorMedia ? editor.editorId : null, showOnboarding === false);
  /** Gear on the home and the packs tab. */
  const openSettings = () => {
    refreshInboxAndSettings();
    setSettingsOpen(true);
  };
  const update = useUpdateCheck();
  const whatsNew = useWhatsNew(showOnboarding);
  const whatsNewOpen = whatsNew.note !== null && !editorMedia;

  useWidgetTabRequests(tabs.openFromWidget);

  // System back on the Packs tab returns to "Erstellen"; there it leaves the app.
  useBackLayer(activeTab === 'packs' && !editorMedia, () => selectTab('create'), BackLevels.tab);

  const incomingPack = useIncomingPack({
    onImported: async (packId, addToWhatsApp) => {
      await refreshPacks();
      selectTab('packs');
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
    onNewPack: tabs.requestNewPack,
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
  const editorHandlers = useStableHandlers({
    onBack: editor.closeEditor,
    onEntered: cover.onEntered,
    onLeaving: cover.onLeaving,
    onStayed: cover.onStayed,
    onRevealHome: toPack.revealHome,
    onSaved: toPack.onSaved,
    onHome: () => void toPack.closeToHome(),
    onRevealPack: toPack.reveal,
    onOpenPack: () => void toPack.close(),
    onPacksUpdated: refreshPacks,
    onOpenWhatsApp: () => void WaStickerBridge.openWhatsApp(),
    onActivatePack: packs.activatePack,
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

  // The main view, the Packs tab and the editor draw behind the status bar themselves.
  const onboarding = showOnboarding === true && !editorMedia;
  // After saving, the pages already stand under the finished sticker ("Zum Pack", usePackArrival).
  const covered = editorMedia !== null;
  // Under the open editor they stay mounted but are not drawn (useEditorCover).
  const showShell = cover.mounted || arrival !== null || toPack.homeRevealed;
  const shellVisible = cover.visible || arrival !== null || toPack.homeRevealed;
  const galleryDue = cover.mounted || toPack.homeRevealed || arrival?.galleryDue === true;
  const editorSeen = covered && !arrival?.revealed && !toPack.homeRevealed;
  const lightStatusBar = (editorSeen && !cover.leaving) || isDark || (darkHeader && !onboarding);

  return (
    <SafeAreaView
      style={[
        styles.safe,
        { backgroundColor: colors.bg },
        !onboarding && styles.safeNoInset,
        !themeLoaded && styles.unseen,
      ]}
    >
      <StatusBar barStyle={lightStatusBar ? 'light-content' : 'dark-content'} />

      {onboarding && <Onboarding onDone={finishOnboarding} onWatcherChanged={capture.setWatcherRunning} />}

      {/* Above a tablet's taskbar the tabs and the nav end where the taskbar starts. */}
      {showShell && (
        <View
          ref={shellRef}
          collapsable={false}
          pointerEvents={covered ? 'none' : 'auto'}
          importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
          style={[StyleSheet.absoluteFill, { marginBottom: navLift }, !shellVisible && styles.unseen]}
        >
          <TabPager
            keys={MAIN_TABS}
            active={activeTab}
            onSelect={selectTab}
            onSettled={tabs.onTabSettled}
            covered={covered}
            swipeEnabled={navSelection === null && navActionBar === null && !bottomHidden}
            style={styles.body}
            renderBackdrop={(position) => <HeaderMorph position={position} heights={HEADER_HEIGHTS} />}
            renderPage={(tab, isActive) =>
              tab === 'create' ? (
                galleryDue && <CreateTab
                  {...createTabHandlers}
                  capturedInbox={capture.capturedInbox}
                  watcherRunning={capture.watcherRunning}
                  unseen={!shellVisible}
                  scrollTopRequest={requests.reselectAt.create}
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
                  active={isActive && !covered}
                  arriving={covered ? arrival?.sticker : undefined}
                  onActionBar={setPackActionBar}
                  onHideBottomNav={setHideBottomNav}
                  packs={packs.packs}
                  packsLoaded={packs.loaded}
                  openRequest={requests.open}
                  createPackRequest={requests.createPackAt}
                  overviewRequest={requests.reselectAt.packs}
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
                onReselect={tabs.reselect}
              />
            )}
          />

          {editor.clipboardNotice ? (
            <View style={styles.notice} pointerEvents="none">
              <Toast tone="info" message={editor.clipboardNotice} />
            </View>
          ) : null}
        </View>
      )}

      {editorMedia && (
        <View style={[styles.editor, !editorSeen && styles.unseen]} pointerEvents={editorSeen ? 'auto' : 'none'}>
          <EditorScreen
            key={editor.editorId}
            media={editorMedia}
            editorId={editor.editorId}
            restoredDraft={editor.restoredDraft}
            soundEdit={editor.soundEdit}
            savedSoundUri={editor.savedSoundUri}
            replaceFileName={editor.replaceFileName}
            recovered={editor.recovered}
            addsVersion={editor.addsVersion}
            onWork={editor.onWork}
            packs={packs.packs}
            preferredPackId={editor.editorPackId}
            origin={editor.editorOrigin}
            overApp={cover.opensOverApp}
            {...editorHandlers}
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
  editor: {
    ...StyleSheet.absoluteFill,
  },
  unseen: {
    opacity: 0,
  },
  body: {
    flex: 1,
  },
  notice: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
    alignItems: 'center',
  },
});
