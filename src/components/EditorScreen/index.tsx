import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import type { LoadedMedia, StickerPackInfo } from '../../types';
import { CropCanvas } from '../CropCanvas';
import { LoopingVideoPreview } from '../LoopingVideoPreview';
import { PreviewExportModal } from '../PreviewExportModal';
import { CropTools } from './CropTools';
import { CutoutTools } from './CutoutTools';
import { modeLabel, subjectOutlinePreview, type EditorMode } from './editorOptions';
import { EditorTopBar } from './EditorTopBar';
import { StyleTools } from './StyleTools';
import { TextTools } from './TextTools';
import { ToolSheet } from './ToolSheet';
import { TrimTools } from './TrimTools';
import { useEditorSettings } from './useEditorSettings';
import { useStickerExport } from './useStickerExport';
import { useToolSheet } from './useToolSheet';
import { useTabDirection } from '../../motion';

/** Left-to-right order of all editor tabs, for the slide direction. */
const MODE_ORDER: EditorMode[] = ['crop', 'style', 'text', 'cutout', 'trim'];

interface EditorScreenProps {
  media: LoadedMedia;
  packs: StickerPackInfo[];
  onBack: () => void;
  /** Leaves the editor to the main screen ("Home" after saving). */
  onHome: () => void;
  /** Pack chosen when the editor was opened from a pack's "+ Neu" tile. */
  preferredPackId?: string | null;
  onPacksUpdated: () => Promise<void>;
  onCreatePack: (name: string, animated: boolean) => Promise<void>;
  onOpenWhatsApp: () => void;
}

export const EditorScreen: React.FC<EditorScreenProps> = ({
  media,
  packs,
  onBack,
  onHome,
  preferredPackId,
  onPacksUpdated,
  onCreatePack,
  onOpenWhatsApp,
}) => {
  const { colors } = useTheme();
  const s = useEditorSettings(media);
  const isAnimated = s.isAnimated;
  const ex = useStickerExport({
    media,
    packs,
    isAnimated,
    styleConfig: s.styleConfig,
    onPacksUpdated,
    preferredPackId,
  });

  const sheet = useToolSheet();
  const toolDirection = useTabDirection(MODE_ORDER, s.mode);

  // Cut-outs have no frame: corners and border become the outline around the subject.
  const cutoutShown = s.cutout.active && !s.cutout.showOriginal;

  const badgeLabel = s.autoDetectedTikTok
    ? 'TikTok erkannt'
    : isAnimated
    ? media.kind.toUpperCase()
    : 'Bild';

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <EditorTopBar title={modeLabel(s.mode)} onBack={onBack} onDone={ex.openPreview} />

      <View style={[styles.canvasWrap, { paddingBottom: sheet.reservedBottom + Space.lg }]}>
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
            cutoutShown && s.cutout.outline
              ? subjectOutlinePreview(s.borderStyle, s.borderColor, s.borderWidthPx)
              : null
          }
          brush={
            s.mode === 'cutout' && s.cutout.brushing
              ? {
                  size: s.cutout.brushSize,
                  erase: s.cutout.tool === 'erase',
                  pendingStrokes: s.cutout.pendingStrokes,
                  onStroke: s.cutout.addStroke,
                }
              : null
          }
          topText={s.topText}
          bottomText={s.bottomText}
          topBox={s.topBox}
          bottomBox={s.bottomBox}
          textEditing={s.mode === 'text'}
          onChangeTextBox={s.setTextBox}
          borderColor={s.borderColor}
          textStyle={s.textStyle}
          videoRenderer={
            media.kind === 'video'
              ? (box) => (
                  <LoopingVideoPreview
                    uri={media.uri}
                    startMs={s.trimStartMs}
                    endMs={s.trimEndMs}
                    speedMultiplier={s.speedMultiplier}
                    paused={ex.previewOpen}
                    scrubMs={s.scrubMs}
                    onProgressMs={s.setPlayheadMs}
                    box={box}
                  />
                )
              : undefined
          }
        />
        <View pointerEvents="none" style={styles.badge}>
          {s.autoDetectedTikTok ? <Sparkle size={12} color={Colors.white} weight="fill" /> : null}
          <Text style={styles.badgeText}>{badgeLabel}</Text>
        </View>
      </View>

      <ToolSheet
        mode={s.mode}
        onSelectMode={s.setMode}
        isAnimated={isAnimated}
        collapsed={sheet.collapsed}
        onToggle={sheet.toggle}
        onExpand={sheet.expand}
        drag={sheet.drag}
        sheetStyle={sheet.sheetStyle}
        toolsStyle={sheet.toolsStyle}
        onSheetLayout={sheet.onSheetLayout}
        onToolsLayout={sheet.onToolsLayout}
        direction={toolDirection}
      >
        {s.mode === 'crop' && (
          <CropTools
            aspectLock={s.aspectLock}
            onSelectAspect={s.selectAspect}
            onAutoCrop={s.runSmartAutoCrop}
            onApplyPreset={s.applyCropPreset}
          />
        )}

        {s.mode === 'style' && (
          <StyleTools
            cornerRadiusRatio={s.cornerRadiusRatio}
            onSelectCorner={s.setCornerRadiusRatio}
            borderStyle={s.borderStyle}
            onSelectBorder={s.setBorderStyle}
            borderColor={s.borderColor}
            onSelectBorderColor={s.setBorderColor}
            recentColors={s.recentColors}
            onRememberColor={s.rememberColor}
            thickBorder={s.thickBorder}
            onToggleThickBorder={s.toggleThickBorder}
          />
        )}

        {s.mode === 'text' && (
          <TextTools
            topText={s.topText}
            onChangeTopText={s.setTopText}
            bottomText={s.bottomText}
            onChangeBottomText={s.setBottomText}
            onResetPositions={s.resetTextBoxes}
            textStyle={s.textStyle}
            onChangeTextStyle={s.updateTextStyle}
            recentColors={s.recentColors}
            onRememberColor={s.rememberColor}
          />
        )}

        {s.mode === 'cutout' && s.cutout.available && <CutoutTools cutout={s.cutout} />}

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
          />
        )}
      </ToolSheet>

      {/* Large 512x512 Preview & Export Sheet */}
      <PreviewExportModal
        visible={ex.previewOpen}
        previewFrames={ex.previewFrames}
        previewFrameDurationMs={ex.previewFrameDurationMs}
        loadingPreview={ex.loadingPreview}
        isAnimated={isAnimated}
        packs={packs}
        selectedPackId={ex.selectedPackId}
        selectedEmoji={ex.selectedEmoji}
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
        onDoneHome={() => {
          ex.closePreview();
          onHome();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  canvasWrap: {
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingTop: Space.xs,
    paddingBottom: Space.lg,
  },
  badge: {
    position: 'absolute',
    top: Space.md,
    right: Space.lg + Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.sm + 2,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlaySoft,
    borderWidth: 1,
    borderColor: Colors.canvasGridLine,
  },
  badgeText: {
    color: Colors.white,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xs,
  },
});
