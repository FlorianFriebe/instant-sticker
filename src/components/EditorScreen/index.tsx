/** Sticker editor screen: canvas, tool sheet with the tabs and the "Weiter" export flow. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WideEditor } from '../../theme';
import { ControlSizeProvider } from '../ui/controlSize';
import { useTheme } from '../../ThemeContext';
import type { EditorDraft, LoadedMedia, StickerPackInfo } from '../../types';
import { DiscardDialog } from '../PreviewExportModal/DiscardDialog';
import { EditorCanvas } from './EditorCanvas';
import { EditorExportModal } from './EditorExportModal';
import { editorModes, hasMovingText, type EditorMode } from './editorOptions';
import { EditorToolPanels } from './EditorToolPanels';
import { EditorTopBar } from './EditorTopBar';
import { MyStyleOverlays } from './myStyle/MyStyleOverlays';
import { MyStylePanel } from './myStyle/MyStylePanel';
import { TextEditBar } from './text/TextEditBar';
import { nextLayerTab } from './text/layerCycle';
import { ToolSheet } from './ToolSheet';
import { useEditorBack } from './useEditorBack';
import { useAutoLoop } from './trim/useAutoLoop';
import { useEditorSettings } from './useEditorSettings';
import { useEditorCheckpoint } from './useEditorCheckpoint';
import { useStickerExport } from './useStickerExport';
import { useStickerSound } from './sound/useStickerSound';
import { useToolSheet } from './useToolSheet';
import { useTabDirection } from '../../motion';
import { SheetActions } from './wide/SheetActions';
import { SidePanel } from './wide/SidePanel';
import { useWideEditor } from './wide/useWideEditor';

/** Left-to-right order of all editor tabs, for the slide direction. */
const MODE_ORDER: EditorMode[] = ['crop', 'text', 'look', 'cutout', 'trim', 'sound'];

interface EditorScreenProps {
  media: LoadedMedia;
  editorId: string;
  restoredDraft: EditorDraft | null;
  soundEdit?: boolean;
  savedSoundUri?: string | null;
  /** "Bearbeiten" of a pack sticker: saving into `preferredPackId` replaces this file. */
  replaceFileName?: string | null;
  packs: StickerPackInfo[];
  onBack: () => void;
  /** Leaves the editor to the main screen ("Home" after saving). */
  onHome: () => void;
  /** Closes the editor and opens this pack on the Packs tab. */
  onOpenPack: (packId: string) => void;
  /** Pack chosen when the editor was opened from a pack's "+ Neu" tile. */
  preferredPackId?: string | null;
  onPacksUpdated: () => Promise<void>;
  onCreatePack: (name: string, animated: boolean) => Promise<void>;
  onOpenWhatsApp: () => void;
  /** Opens WhatsApp's "add / update pack" dialog for this pack. */
  /** Resolves true once WhatsApp confirms the pack. */
  onActivatePack: (packId: string) => Promise<boolean>;
}

export const EditorScreen: React.FC<EditorScreenProps> = ({
  media: original,
  editorId,
  restoredDraft,
  soundEdit,
  savedSoundUri,
  replaceFileName,
  packs,
  onBack,
  onHome,
  onOpenPack,
  preferredPackId,
  onPacksUpdated,
  onCreatePack,
  onOpenWhatsApp,
  onActivatePack,
}) => {
  const { colors } = useTheme();
  const s = useEditorSettings(original, restoredDraft?.settings, soundEdit);
  // The photo as edited: after "Drehen" a turned copy of the original.
  const media = s.source;
  // A moving text ("Text → Effekt") makes even a photo an animated sticker.
  const exportAnimated = s.isAnimated || hasMovingText(s.memeTexts.texts);
  const isAnimated = s.isAnimated;
  const autoLoop = useAutoLoop(s, original, restoredDraft !== null || soundEdit === true);
  // The sticker's sound (#344): plays along with the preview, goes with the sticker when saved.
  const sound = useStickerSound({
    videoDurationMs: media.durationMs,
    savedSoundUri,
    ownSoundUri: original.kind === 'video' ? original.uri : null,
    defaultSoundEnabled: original.defaultStickerSound !== false,
    restored: restoredDraft?.sound,
    animated: isAnimated,
    trimStartMs: s.trimStartMs,
    trimEndMs: s.trimEndMs,
    speed: s.speedMultiplier,
    playback: s.playback,
    reverse: s.reverse,
    // A still image plays its sound only while "Ton" is open.
    playing: isAnimated ? s.parkedMs === null && s.scrubMs === null : s.mode === 'sound',
  });
  // The whole editor state: checkpoint against crashes, and kept with the saved sticker ("Bearbeiten").
  const project: EditorDraft = {
    version: 1,
    id: editorId,
    original,
    galleryUri: restoredDraft?.galleryUri ?? original.uri,
    packId: null,
    settings: s.draft,
    sound: sound.draft,
  };
  const ex = useStickerExport({
    media,
    originalUri: project.galleryUri,
    editorId,
    packs,
    isAnimated: exportAnimated,
    styleConfig: s.styleConfig,
    onPacksUpdated,
    preferredPackId,
    project,
    replaceFileName,
    soundForSave: sound.forSave,
  });
  useEditorCheckpoint({ ...project, packId: ex.selectedPackId }, s.autoCropDone && !ex.saveResult);

  const sheet = useToolSheet();
  const toolDirection = useTabDirection(MODE_ORDER, s.mode);

  const texts = s.memeTexts;
  const editingIndex = texts.texts.findIndex((t) => t.id === texts.editingId);
  const editingItem = editingIndex >= 0 ? texts.texts[editingIndex] : null;
  const art = s.art;
  const back = useEditorBack(editingItem != null, texts.finishEditing, onBack);
  const insets = useSafeAreaInsets();
  const wide = useWideEditor({ typing: editingItem != null });
  const modes = editorModes(isAnimated, original.textOnly === true);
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
    <EditorToolPanels s={s} media={media} isAnimated={isAnimated} textOnly={original.textOnly === true} sound={sound} />
  );
  const side = wide.frame === 'side';
  const canvas = (
    <EditorCanvas
      s={s}
      media={media}
      isAnimated={isAnimated}
      paused={ex.previewOpen}
      reservedBottom={wide.frame === 'side' ? 0 : sheet.reservedBottom}
      autoLoop={autoLoop != null}
    />
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      {/* One tree for every frame: rotating or moving the panel never remounts the picture
          (a remount reloads the video and every layer). Across, the panel's side comes from the row direction. */}
      <View style={side ? [styles.row, wide.side === 'left' && styles.rowLeft] : styles.column}>
        {side ? null : (
          <EditorTopBar
            onHome={back.confirm}
            onDone={ex.openPreview}
            canUndo={s.history.canUndo}
            canRedo={s.history.canRedo}
            onUndo={s.history.undo}
            onRedo={s.history.redo}
            onStyle={openStyle}
            mirrored={wide.frame === 'tall' && wide.side === 'left'}
            slim={wide.frame === 'tall'}
          />
        )}
        <View style={[styles.canvasArea, side && { paddingTop: insets.top, paddingBottom: insets.bottom }]}>{canvas}</View>
        {side ? (
          <SidePanel
            side={wide.side}
            collapsed={!wide.panelOpen}
            onToggle={wide.togglePanel}
            onSwitchSide={wide.switchSide}
            fill={styleInCard}
            onDone={ex.openPreview}
            mode={s.mode}
            modes={modes}
            onSelectMode={selectMode}
            layerTab={art.layerTab}
            cropPage={wide.frame !== "phone" ? (s.cropTool === "turn" || s.cropTool === "border" ? 1 : 0) : undefined}
            onHome={back.confirm}
            onStyle={openStyle}
            canUndo={s.history.canUndo}
            canRedo={s.history.canRedo}
            onUndo={s.history.undo}
            onRedo={s.history.redo}
          >
            {tools}
          </SidePanel>
        ) : null}
      </View>

      {wide.frame !== 'side' && (
        <ToolSheet
          mode={s.mode}
          onSelectMode={selectMode}
          layerTab={art.layerTab}
            cropPage={wide.frame !== "phone" ? (s.cropTool === "turn" || s.cropTool === "border" ? 1 : 0) : undefined}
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
                onDone={ex.openPreview}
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
        onCreatePack={onCreatePack}
        onOpenWhatsApp={onOpenWhatsApp}
        onActivatePack={onActivatePack}
        onHome={onHome}
        onOpenPack={onOpenPack}
      />
      <DiscardDialog
        visible={back.confirmVisible}
        onCancel={back.cancel}
        onDiscard={back.discard}
        title="Bearbeitung verlassen?"
        message="Deine Änderungen an diesem Sticker gehen verloren."
        discardLabel="Verlassen"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  row: { flex: 1, flexDirection: 'row' },
  rowLeft: { flexDirection: 'row-reverse' },
  column: { flex: 1 },
  canvasArea: { flex: 1 },
});
