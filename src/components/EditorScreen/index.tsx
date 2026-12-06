import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import type { LoadedMedia, StickerPackInfo } from '../../types';
import { CropCanvas } from '../CropCanvas';
import { LoopingVideoPreview } from '../LoopingVideoPreview';
import { PreviewExportModal } from '../PreviewExportModal';
import { DiscardDialog } from '../PreviewExportModal/DiscardDialog';
import { CropTools } from './CropTools';
import { CutoutTools } from './CutoutTools';
import { editorModes, hasMovingText, type EditorMode } from './editorOptions';
import { CutoutCanvasBar } from './CutoutCanvasBar';
import { formatSeconds, formatTime, playbackLengthMs } from './editorFormat';
import { TrimBadge } from './TrimBadge';
import { frameNumber } from './trimMath';
import { EditorTopBar } from './EditorTopBar';
import { MyStyleOverlays } from './MyStyleOverlays';
import { TextEditBar } from './TextEditBar';
import { TextTools } from './TextTools';
import { LookTools } from './LookTools';
import { PenTools } from './PenTools';
import { LayerTools } from './LayerTools';
import { StickerSearch } from './StickerSearch';
import { FrameCutoutTools } from './FrameCutoutTools';
import { previewFilter } from '../../look/lookMath';
import { ToolSheet } from './ToolSheet';
import { TrimTools } from './TrimTools';
import { useEditorBack } from './useEditorBack';
import { useEditorSettings } from './useEditorSettings';
import { useMemeTextLayouts } from './useMemeTextLayouts';
import { useStickerExport } from './useStickerExport';
import { useToolSheet } from './useToolSheet';
import { useTabDirection } from '../../motion';

/** Left-to-right order of all editor tabs, for the slide direction. */
const MODE_ORDER: EditorMode[] = ['crop', 'text', 'look', 'cutout', 'trim'];

interface EditorScreenProps {
  media: LoadedMedia;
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
  const s = useEditorSettings(original);
  // The photo as edited: after "Drehen" a turned copy of the original.
  const media = s.source;
  // A moving text ("Text → Effekt") makes even a photo an animated sticker.
  const exportAnimated = s.isAnimated || hasMovingText(s.memeTexts.texts);
  const isAnimated = s.isAnimated;
  const ex = useStickerExport({
    media,
    originalUri: original.uri,
    packs,
    isAnimated: exportAnimated,
    styleConfig: s.styleConfig,
    onPacksUpdated,
    preferredPackId,
  });

  const sheet = useToolSheet();
  const toolDirection = useTabDirection(MODE_ORDER, s.mode);

  // Cut-outs have no frame: corners and border become the outline around the subject.
  const cutoutShown = s.cutout.active && !s.cutout.showOriginal;

  const texts = s.memeTexts;
  // Width/height of the cropped image, for the native text layout.
  const cropAspect = (s.crop.width * media.width) / Math.max(1, s.crop.height * media.height);
  const textLayouts = useMemeTextLayouts(texts.texts, cropAspect);
  const editingIndex = texts.texts.findIndex((t) => t.id === texts.editingId);
  const editingItem = editingIndex >= 0 ? texts.texts[editingIndex] : null;
  const art = s.art;
  const paintPen = s.mode === 'text' && art.layerTab === 'pen';
  const back = useEditorBack(editingItem != null, texts.finishEditing, onBack);

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <EditorTopBar
        onBack={onBack}
        onDone={ex.openPreview}
        canUndo={s.history.canUndo}
        canRedo={s.history.canRedo}
        onUndo={s.history.undo}
        onRedo={s.history.redo}
        onStyle={s.myStyle.openMenu}
      />

      <View style={[styles.canvasWrap, { paddingBottom: sheet.reservedBottom + Space.lg }]}>
        <View style={styles.canvas}>
          <CropCanvas
            key={media.uri}
            media={media}
            crop={s.crop}
            aspectLock={s.aspectLock}
            onCommitCrop={s.setCrop}
            cornerRadiusRatio={cutoutShown ? 0 : s.cornerRadiusRatio}
            borderStyle={cutoutShown ? 'none' : s.borderStyle}
            borderWidthPx={s.borderWidthPx}
            cutoutUri={cutoutShown ? s.cutout.activeUri : null}
            subjectOutline={
              cutoutShown && s.cutout.outlinePx > 0
                ? { color: s.cutout.outlineColor, radius512: s.cutout.outlinePx }
                : null
            }
            cutoutBackdrop={
              cutoutShown ? { opacity: s.cutout.backdropOpacity, tint: s.cutout.backdropTint } : null
            }
            brush={
              s.mode === 'cutout' && s.cutout.brushing
                ? {
                    size: s.cutout.brushSize,
                    erase: s.cutout.brushTool === 'erase',
                    pendingStrokes: s.cutout.pendingStrokes,
                    onStroke: s.cutout.addStroke,
                  }
                : null
            }
            lookFilter={previewFilter(art.look)}
            strokes={art.strokes}
            pen={
              paintPen ? { color: art.penColor, size: art.penSize, onStroke: art.addStroke } : null
            }
            fitToCrop={s.mode !== 'crop'}
            texts={texts.texts}
            textLayouts={textLayouts}
            selectedTextId={texts.selectedId}
            textEditing={s.mode === 'text' && art.layerTab !== 'pen'}
            onSelectText={texts.select}
            onEditText={art.layerTab === 'text' ? texts.edit : texts.select}
            onChangeTextBox={texts.setBox}
            onToggleTextLock={texts.toggleLock}
            borderColor={s.borderColor}
            videoRenderer={
              media.kind === 'video'
                ? (box) => (
                    <LoopingVideoPreview
                      uri={media.uri}
                      startMs={s.trimStartMs}
                      endMs={s.trimEndMs}
                      speedMultiplier={s.speedMultiplier}
                      playback={s.playback}
                      paused={ex.previewOpen}
                      scrubMs={s.scrubMs ?? s.parkedMs}
                      onProgressMs={s.setPlayheadMs}
                      box={box}
                    />
                  )
                : undefined
            }
          />
          {s.mode === 'cutout' && s.cutout.active ? <CutoutCanvasBar cutout={s.cutout} /> : null}
          {s.mode === 'trim' && isAnimated ? (
            <TrimBadge
              label={
                s.trimFine
                  ? `Bild ${frameNumber(s.trimFine === 'start' ? s.trimStartMs : s.trimEndMs)} · ${formatTime(
                      s.trimFine === 'start' ? s.trimStartMs : s.trimEndMs,
                      2
                    )}`
                  : `${formatTime(s.trimStartMs, 1)} – ${formatTime(s.trimEndMs, 1)} · ${formatSeconds(
                      playbackLengthMs(s.trimStartMs, s.trimEndMs, s.speedMultiplier)
                    )}`
              }
            />
          ) : null}
        </View>
      </View>

      <ToolSheet
        mode={s.mode}
        onSelectMode={s.setMode}
        modes={editorModes(isAnimated, original.textOnly === true)}
        collapsed={sheet.collapsed}
        onToggle={sheet.toggle}
        onExpand={sheet.expand}
        drag={sheet.drag}
        sheetStyle={sheet.sheetStyle}
        toolsStyle={sheet.toolsStyle}
        onSheetHeight={sheet.onSheetHeight}
        onToolsHeight={sheet.onToolsHeight}
        direction={toolDirection}
      >
        {s.mode === 'crop' && (
          <CropTools
            tool={s.cropTool}
            onSelectTool={s.setCropTool}
            aspectLock={s.aspectLock}
            crop={s.crop}
            customAspect={s.customAspect}
            onChangeCustomAspect={s.setCustomAspect}
            onSelectAspect={s.selectAspect}
            onAutoCrop={s.runSmartAutoCrop}
            onApplyPreset={s.applyCropPreset}
            cornerRadiusRatio={s.cornerRadiusRatio}
            onChangeCorner={s.setCornerRadiusRatio}
            borderWidthPx={s.borderWidthPx}
            onChangeBorderWidth={s.setBorderWidthPx}
            borderColor={s.borderColor}
            onSelectBorderColor={s.selectBorderColor}
            recentColors={s.recentColors}
            onRememberColor={s.rememberColor}
            turn={
              isAnimated || original.textOnly
                ? null
                : { orientation: s.orientation, busy: s.orienting, onTurn: s.turn, onMirror: s.mirror }
            }
          />
        )}

        {s.mode === 'text' && (
          <LayerTools
            tab={art.layerTab}
            onSelectTab={art.setLayerTab}
            text={
              <TextTools
                texts={texts.texts}
                selectedId={texts.selectedId}
                canAdd={texts.canAdd}
                onAdd={texts.add}
                onSelect={texts.select}
                onEdit={texts.edit}
                onRemove={texts.remove}
                tab={s.textTab}
                onSelectTab={s.setTextTab}
                textStyle={texts.activeStyle}
                onChangeTextStyle={texts.updateStyle}
                recentColors={s.recentColors}
                onRememberColor={s.rememberColor}
                stillSource={!isAnimated}
                aspect={cropAspect}
                onChangeBox={texts.setBox}
                onToggleLock={texts.toggleLock}
              />
            }
            pen={
              <PenTools
                penColor={art.penColor}
                onSelectPenColor={art.setPenColor}
                penSize={art.penSize}
                onChangePenSize={art.setPenSize}
                strokeCount={art.strokes.length}
                onRemoveLast={art.removeLastStroke}
                onClear={art.clearStrokes}
                recentColors={s.recentColors}
                onRememberColor={s.rememberColor}
              />
            }
            sticker={<StickerSearch canAdd={texts.canAdd} onAdd={texts.addEmoji} />}
          />
        )}

        {s.mode === 'look' && (
          <LookTools
            look={art.look}
            onChange={art.updateLook}
            tab={art.lookTab}
            onSelectTab={art.setLookTab}
            thumbUri={media.kind === 'video' ? (s.timelineThumbs[0] ?? null) : media.uri}
          />
        )}


        {s.mode === 'cutout' && s.cutout.available && (
          <CutoutTools cutout={s.cutout} recentColors={s.recentColors} onRememberColor={s.rememberColor} />
        )}

        {s.mode === 'cutout' && isAnimated && (
          <FrameCutoutTools
            on={art.frameCutout}
            onToggle={art.setFrameCutout}
            outlinePx={art.frameOutlinePx}
            onChangeOutline={art.setFrameOutlinePx}
            outlineColor={art.frameOutlineColor}
            onSelectOutlineColor={art.setFrameOutlineColor}
            recentColors={s.recentColors}
            onRememberColor={s.rememberColor}
          />
        )}

        {s.mode === 'trim' && isAnimated && (
          <TrimTools
            durationMs={media.durationMs}
            trimStartMs={s.trimStartMs}
            trimEndMs={s.trimEndMs}
            playheadMs={s.playheadMs}
            thumbnails={s.timelineThumbs}
            onChangeRange={s.setTrimRange}
            onScrubChange={s.setScrubMs}
            speedMultiplier={s.speedMultiplier}
            onSelectSpeed={s.setSpeedMultiplier}
            playback={s.playback}
            onSelectPlayback={s.setPlayback}
            tab={s.trimTab}
            onSelectTab={s.setTrimTab}
            fine={s.trimFine}
            onFineChange={s.setTrimFine}
            parkedMs={s.parkedMs}
            onPark={s.setParkedMs}
            canPlay={media.kind === 'video'}
            onMakeStill={s.makeStill}
            stillBusy={s.orienting}
          />
        )}
      </ToolSheet>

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
      <PreviewExportModal
        visible={ex.previewOpen}
        previewFrames={ex.previewFrames}
        playback={s.playback}
        previewFrameDurationMs={ex.previewFrameDurationMs}
        loadingPreview={ex.loadingPreview}
        isAnimated={exportAnimated}
        packs={packs}
        selectedPackId={ex.selectedPackId}
        selectedEmoji={ex.selectedEmoji}
        suggestedEmojis={ex.suggestedEmojis}
        saving={ex.saving}
        saveResult={ex.saveResult}
        canDeleteOriginal={ex.canDeleteOriginal}
        originalDeleted={ex.originalDeleted}
        onSelectPack={ex.setSelectedPackId}
        onCreatePack={async (name, animated) => {
          await onCreatePack(name, animated);
        }}
        onSelectEmoji={ex.setSelectedEmoji}
        onBackToEdit={ex.closePreview}
        onSave={ex.saveSticker}
        fullPack={ex.fullPack}
        followUpPackName={ex.followUpPackName}
        onReplaceInFullPack={ex.replaceAndSave}
        onNewPackFromFull={ex.newPackAndSave}
        onCloseFullPack={ex.closeFullPack}
        tooLargeKb={ex.tooLargeKb}
        playbackMs={(s.trimEndMs - s.trimStartMs) / s.speedMultiplier}
        onShorten={(ratio) => {
          const length = Math.round((s.trimEndMs - s.trimStartMs) * ratio);
          s.setTrimRange(s.trimStartMs, s.trimStartMs + length);
          ex.closeTooLarge();
          ex.closePreview();
          s.setMode('trim');
        }}
        onTrimManually={() => {
          ex.closeTooLarge();
          ex.closePreview();
          s.setMode('trim');
        }}
        onCloseTooLarge={ex.closeTooLarge}
        whatsAppMissing={ex.whatsAppMissing}
        onCloseWhatsAppMissing={ex.closeWhatsAppMissing}
        onDeleteOriginal={ex.deleteOriginal}
        onOpenWhatsApp={onOpenWhatsApp}
        onActivatePack={onActivatePack}
        onDoneHome={() => {
          ex.closePreview();
          onHome();
        }}
        onDoneOpenPack={(packId) => {
          ex.closePreview();
          onOpenPack(packId);
        }}
      />
      <DiscardDialog
        visible={back.confirmVisible}
        onCancel={back.cancel}
        onDiscard={back.discard}
        message="Der Editor wird geschlossen. Der Sticker wird nicht gespeichert."
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  canvas: { flex: 1 },
  canvasWrap: {
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingTop: Space.xs,
    paddingBottom: Space.lg,
  },
});
