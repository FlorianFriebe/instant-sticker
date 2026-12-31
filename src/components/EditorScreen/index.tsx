/** Sticker editor screen: canvas, tool sheet with the tabs and the "Fertig" export flow. */
import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WideEditor } from '../../theme';
import { ControlSizeProvider } from '../ui/controlSize';
import { CaretLeft } from '../../icons';
import { useTheme } from '../../ThemeContext';
import type { CreateStickerResult, EditorDraft, LoadedMedia, StickerPackInfo } from '../../types';
import { DiscardDialog } from '../PreviewExportModal/DiscardDialog';
import { EditorCanvas } from './EditorCanvas';
import { EditorExportModal } from './EditorExportModal';
import { EditorHeroCanvas, EditorHeroRoot, EditorHeroSideWrap } from './EditorHeroWrap';
import { useEditorHeroTransition } from './useEditorHeroTransition';
import { editorModes, hasMovingText, type EditorMode } from './editorOptions';
import { EditorToolPanels } from './EditorToolPanels';
import { EditorTopBar } from './EditorTopBar';
import { MyStyleOverlays } from './myStyle/MyStyleOverlays';
import { MyStylePanel } from './myStyle/MyStylePanel';
import { TextEditBar } from './text/TextEditBar';
import { nextLayerTab } from './text/layerCycle';
import { ToolSheet } from './ToolSheet';
import { existsOnlyHere } from './unsavedLogic';
import { useEditorBack } from './useEditorBack';
import { useUnsavedWork } from './useUnsavedWork';
import type { EditorWork } from '../../app/useEditorLauncher';
import { useAutoLoop } from './trim/useAutoLoop';
import { useFinishCutout } from './cutout/useFinishCutout';
import { useEditorSettings } from './useEditorSettings';
import { useEditorCheckpoint } from './useEditorCheckpoint';
import { useStickerExport } from './useStickerExport';
import { useSavedReport } from './useSavedReport';
import { withStillVolumePoints, withVolumePoints } from './sound/fadePoints';
import { useStickerSound } from './sound/useStickerSound';
import { rangeLabel } from './trim/trimMath';
import { useToolSheet } from './useToolSheet';
import { useTabDirection, type WindowRect } from '../../motion';
import { BackLevels, useBackLayer } from '../../navigation';
import { SheetActions } from './wide/SheetActions';
import { SidePanel } from './wide/SidePanel';
import { useWideEditor } from './wide/useWideEditor';

/** Left-to-right order of all editor tabs, for the slide direction. */
const MODE_ORDER: EditorMode[] = ['crop', 'text', 'look', 'cutout', 'trim', 'sound'];
const NOOP = () => {};

interface EditorScreenProps {
  media: LoadedMedia;
  editorId: string;
  restoredDraft: EditorDraft | null;
  soundEdit?: boolean;
  savedSoundUri?: string | null;
  /** "Bearbeiten" of a pack sticker: saving into `preferredPackId` replaces this file. */
  replaceFileName?: string | null;
  /** Work brought back after the app was closed. */
  recovered?: boolean;
  /** An older sticker opened as a picture: saving adds a version, the old one stays. */
  addsVersion?: boolean;
  /** What a new picture arriving from outside would destroy, and the recovery copy to drop with it. */
  onWork?: (work: EditorWork) => void;
  packs: StickerPackInfo[];
  /** Tapped gallery tile bounds in window dp for the hero enter/exit transition. */
  origin?: WindowRect | null;
  /** The app's pages show behind the editor while it opens. */
  overApp?: boolean;
  /** Closes the editor; false = it could not be closed. */
  onBack: () => void | boolean | Promise<void | boolean>;
  /** See `useEditorHeroTransition`. */
  onEntered?: () => void;
  onLeaving?: () => void;
  onStayed?: () => void;
  /** The finished sticker is on screen (time to prepare its pack page), or null: no longer. */
  onSaved: (result: CreateStickerResult | null) => void;
  /** Leaves the editor to the main screen ("Home" after saving). */
  onHome: () => void;
  /** Brings up the main screen behind the save flow, before it fades. */
  onRevealHome?: () => void;
  /** "Zum Pack": shows the pack page behind the save flow; resolves with the new sticker's place on it. */
  onRevealPack: (result: CreateStickerResult) => Promise<WindowRect | null>;
  /** Closes the editor on top of the pack page. */
  onOpenPack: () => void;
  /** Pack chosen when the editor was opened from a pack's "+ Neu" tile. */
  preferredPackId?: string | null;
  onPacksUpdated: () => Promise<void>;
  onOpenWhatsApp: () => void;
  /** Opens WhatsApp's "add / update pack" dialog for this pack. */
  /** Resolves true once WhatsApp confirms the pack. */
  onActivatePack: (packId: string) => Promise<boolean>;
}

/** Memoised: App passes stable callbacks, so bringing up the pack page underneath does not redraw it. */
export const EditorScreen = memo(function EditorScreen({
  media: original,
  editorId,
  restoredDraft,
  soundEdit,
  savedSoundUri,
  replaceFileName,
  recovered = false,
  addsVersion = false,
  onWork,
  packs,
  origin = null,
  overApp = true,
  onBack,
  onEntered,
  onLeaving,
  onStayed,
  onSaved,
  onHome,
  onRevealHome,
  onRevealPack,
  onOpenPack,
  preferredPackId,
  onPacksUpdated,
  onOpenWhatsApp,
  onActivatePack,
}: EditorScreenProps) {
  const { colors } = useTheme();
  const [restoredSound] = useState(() =>
    restoredDraft && restoredDraft.settings.picture.source.kind !== 'static'
      ? withVolumePoints(restoredDraft.sound, restoredDraft.settings.style)
      : withStillVolumePoints(restoredDraft?.sound));
  const s = useEditorSettings(original, restoredDraft?.settings, soundEdit, restoredSound?.volumePoints);
  // The photo as edited: after "Drehen" a turned copy of the original.
  const media = s.source;
  // A moving text ("Text → Effekt") makes even a photo an animated sticker.
  const exportAnimated = s.isAnimated || hasMovingText(s.memeTexts.texts);
  const isAnimated = s.isAnimated;
  const loops = useAutoLoop(s, original, restoredDraft !== null || soundEdit === true);
  // The sticker's sound (#344): plays along with the preview, goes with the sticker when saved.
  const sound = useStickerSound({
    videoDurationMs: media.durationMs,
    savedSoundUri,
    ownSoundUri: original.kind === 'video' ? original.uri : null,
    defaultSoundEnabled: original.defaultStickerSound !== false,
    restored: restoredSound,
    animated: isAnimated,
    trimStartMs: s.trimStartMs,
    trimEndMs: s.trimEndMs,
    speed: s.speedMultiplier,
    tempoPoints: s.tempoPoints,
    volumePoints: s.volumePoints,
    onVolumePoints: s.setVolumePoints,
    playback: s.playback,
    reverse: s.reverse,
    // A still image plays its sound only while "Ton" is open.
    followsPicture: media.kind === 'video',
    playing: isAnimated ? s.parkedMs === null && s.scrubMs === null : s.mode === 'sound',
  });
  const work = useUnsavedWork({
    editorId,
    settings: s.draft,
    sound: sound.draft,
    ready: s.autoCropDone,
    startsUnsaved: recovered || (existsOnlyHere(original) && !replaceFileName),
  });
  // The whole editor state: checkpoint against crashes, and kept with the saved sticker ("Bearbeiten").
  const project: EditorDraft = {
    version: 1,
    id: work.draftId,
    original,
    galleryUri: restoredDraft?.galleryUri ?? original.uri,
    packId: null,
    settings: s.draft,
    sound: sound.draft,
  };
  const ex = useStickerExport({
    media,
    originalUri: project.galleryUri,
    editorId: work.draftId,
    packs,
    isAnimated: exportAnimated,
    styleConfig: s.styleConfig,
    onPacksUpdated,
    preferredPackId,
    project,
    replaceFileName,
    soundForSave: sound.forSave,
    onStored: work.markSaved,
  });
  const finish = useFinishCutout(s.cutout, ex.openPreview);
  useSavedReport(ex.previewOpen && !ex.saving ? ex.saveResult : null, onSaved);
  useEditorCheckpoint(
    { ...project, packId: ex.selectedPackId, replaceFileName: ex.replacesFileName ?? undefined },
    s.autoCropDone && !work.stored
  );
  // "Wohin damit?" and a running save are work too, even with nothing changed by hand.
  const busy = work.unsaved || ex.saving || (ex.previewOpen && !ex.saveResult);
  const { draftId } = work;
  useEffect(() => onWork?.({ editorId, draftId, unsaved: busy }), [onWork, editorId, draftId, busy]);

  const toolDirection = useTabDirection(MODE_ORDER, s.mode);

  const texts = s.memeTexts;
  const editingIndex = texts.texts.findIndex((t) => t.id === texts.editingId);
  const editingItem = editingIndex >= 0 ? texts.texts[editingIndex] : null;
  const art = s.art;
  const insets = useSafeAreaInsets();
  const wide = useWideEditor({ typing: editingItem != null });
  const sheet = useToolSheet(wide.low);
  const side = wide.frame === 'side';
  const reservedBottom = side ? 0 : sheet.reservedBottom;
  const hero = useEditorHeroTransition({
    origin,
    overApp,
    picture: {
      mediaWidth: media.width,
      mediaHeight: media.height,
      reservedBottom,
      padTop: side ? insets.top : 0,
      padBottom: side ? insets.bottom : 0,
    },
    ready: side || sheet.measured,
    onBack,
    onEntered,
    onLeaving,
    onStayed,
  });
  const back = useEditorBack(editingItem != null, texts.finishEditing, hero.leave, work.unsaved);
  useBackLayer(hero.leaving, NOOP, BackLevels.editor);
  const modes = editorModes(isAnimated, original.textOnly === true);
  const cropPage = wide.frame !== 'phone' ? (s.cropTool === 'turn' || s.cropTool === 'border' ? 1 : 0) : undefined;
  // A tap on the open "Text" tab moves on: Text → Stift → Sticker.
  const selectMode = (m: EditorMode) => {
    if (m === 'crop' && s.mode === 'crop' && wide.frame !== 'phone') {
      s.setCropTool(s.cropTool === 'format' || s.cropTool === 'corner' ? (isAnimated ? 'border' : 'turn') : 'format');
      return;
    }
    if (m !== 'text' || s.mode !== 'text') {
      s.setMode(m);
      return;
    }
    const next = nextLayerTab(art.layerTab);
    art.setLayerTab(next);
  };
  // Tablet (M1): "Mein Stil" opens in the settings card in place of the tools.
  const styleInCard = wide.frame !== 'phone' && s.myStyle.panelOpen;
  const openStyle = wide.frame === 'phone' ? s.myStyle.openMenu : s.myStyle.openPanel;
  const tools = styleInCard ? (
    <MyStylePanel state={s.myStyle} recentColors={s.recentColors} onRememberColor={s.rememberColor} />
  ) : (
    <EditorToolPanels s={s} media={media} isAnimated={isAnimated} textOnly={original.textOnly === true} sound={sound} loops={loops} />
  );
  const canvas = (
    <EditorCanvas
      s={s}
      media={media}
      isAnimated={isAnimated}
      paused={ex.previewOpen}
      finishing={finish.waiting}
      reservedBottom={reservedBottom}
      onRunMs={sound.followPicture}
      soundLabel={sound.source !== 'off' ? rangeLabel(sound.placement.fromMs, sound.placement.toMs) : null}
    />
  );

  return (
    <EditorHeroRoot hero={hero} backgroundColor={colors.bg}>
      {/* One tree for every frame: rotating or moving the panel never remounts the picture
          (a remount reloads the video and every layer). Across, the panel's side comes from the row direction. */}
      {/* On the way out the picture flies in front of the fading tools, not behind them. */}
      <View
        collapsable={false}
        style={[side ? [styles.row, wide.side === 'left' && styles.rowLeft] : styles.column, hero.leaving && styles.inFront]}
      >
        {side ? null : (
          <Animated.View style={hero.topBarStyle}>
            <EditorTopBar
              onHome={hero.leaving ? NOOP : back.confirm}
              onDone={finish.done}
              canUndo={s.history.canUndo}
              canRedo={s.history.canRedo}
              onUndo={s.history.undo}
              onRedo={s.history.redo}
              onStyle={openStyle}
              mirrored={wide.frame === 'tall' && wide.side === 'left'}
              slim={wide.frame === 'tall'}
            />
          </Animated.View>
        )}
        <View style={styles.canvasArea}>
          <EditorHeroCanvas
            hero={hero}
            contentPadding={side ? { paddingTop: insets.top, paddingBottom: insets.bottom } : undefined}
          >
            {canvas}
          </EditorHeroCanvas>
        </View>
        {side ? (
          <EditorHeroSideWrap hero={hero} collapsed={!wide.panelOpen}>
            <SidePanel
              side={wide.side}
              collapsed={!wide.panelOpen}
              onToggle={wide.togglePanel}
              onSwitchSide={wide.switchSide}
              fill={styleInCard}
              onDone={finish.done}
              mode={s.mode}
              modes={modes}
              onSelectMode={selectMode}
              layerTab={art.layerTab}
              cropPage={cropPage}
              onHome={hero.leaving ? NOOP : back.confirm}
              onStyle={openStyle}
              canUndo={s.history.canUndo}
              canRedo={s.history.canRedo}
              onUndo={s.history.undo}
              onRedo={s.history.redo}
            >
              {tools}
            </SidePanel>
          </EditorHeroSideWrap>
        ) : null}
      </View>

      {wide.frame !== 'side' && (
        <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, hero.chromeStyle]}>
          <ToolSheet
            mode={s.mode}
            onSelectMode={selectMode}
            layerTab={art.layerTab}
            cropPage={cropPage}
            modes={modes}
            collapsed={sheet.collapsed}
            onToggle={sheet.toggle}
            onExpand={sheet.expand}
            drag={sheet.drag}
            sheetStyle={sheet.sheetStyle}
            toolsStyle={sheet.toolsStyle}
            onSheetHeight={sheet.onSheetHeight}
            onToolsHeight={sheet.onToolsHeight}
            direction={toolDirection}
            toolsHeight={wide.frame === 'tall' ? WideEditor.sheetToolsHeight : undefined}
            footer={
              wide.frame === 'tall' ? (
                <SheetActions
                  canUndo={s.history.canUndo}
                  canRedo={s.history.canRedo}
                  onUndo={s.history.undo}
                  onRedo={s.history.redo}
                  onDone={finish.done}
                  mirrored={wide.side === 'left'}
                />
              ) : undefined
            }
          >
            {wide.frame === 'tall' ? (
              <ControlSizeProvider wide columns={2} cards>
                {tools}
              </ControlSizeProvider>
            ) : (
              tools
            )}
          </ToolSheet>
        </Animated.View>
      )}

      {s.mode === 'text' && art.layerTab === 'text' && editingItem ? (
        <TextEditBar
          key={editingItem.id}
          number={editingIndex + 1}
          value={editingItem.text}
          onChangeText={(t) => texts.setText(editingItem.id, t)}
          textStyle={editingItem.style}
          onChangeTextStyle={texts.updateStyle}
          onDone={texts.finishEditing}
        />
      ) : null}

      {/* Large 512x512 Preview & Export Sheet */}
      <MyStyleOverlays state={s.myStyle} recentColors={s.recentColors} onRememberColor={s.rememberColor} />
      <EditorExportModal
        s={s}
        ex={ex}
        packs={packs}
        exportAnimated={exportAnimated}
        addsVersion={addsVersion && ex.ownPackId === null}
        onOpenWhatsApp={onOpenWhatsApp}
        onActivatePack={onActivatePack}
        onHome={onHome}
        onRevealHome={onRevealHome}
        onRevealPack={onRevealPack}
        onOpenPack={onOpenPack}
      />
      <DiscardDialog
        visible={back.confirmVisible && !hero.leaving}
        onCancel={back.cancel}
        onDiscard={hero.leaving ? NOOP : back.discard}
        icon={<CaretLeft size={30} color={colors.accent} weight="bold" />}
        title="Bearbeitung verlassen?"
        message="Deine Änderungen an diesem Sticker gehen verloren."
        discardLabel="Verlassen"
      />
    </EditorHeroRoot>
  );
});

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  rowLeft: { flexDirection: 'row-reverse' },
  column: { flex: 1 },
  inFront: { zIndex: 1 },
  canvasArea: { flex: 1 },
});
