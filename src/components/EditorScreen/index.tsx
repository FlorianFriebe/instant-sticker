import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Sparkle } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import type { LoadedMedia, StickerPackInfo } from '../../types';
import { CropCanvas } from '../CropCanvas';
import { LoopingVideoPreview } from '../LoopingVideoPreview';
import { PreviewExportModal } from '../PreviewExportModal';
import { BottomSheet } from '../ui';
import { CropTools } from './CropTools';
import { modeLabel } from './editorOptions';
import { EditorTopBar } from './EditorTopBar';
import { ModeBar } from './ModeBar';
import { StyleTools } from './StyleTools';
import { TextTools } from './TextTools';
import { TrimTools } from './TrimTools';
import { useEditorSettings } from './useEditorSettings';
import { useStickerExport } from './useStickerExport';

interface EditorScreenProps {
  media: LoadedMedia;
  packs: StickerPackInfo[];
  onBack: () => void;
  onPacksUpdated: () => Promise<void>;
  onCreatePack: (name: string, animated: boolean) => Promise<void>;
  onOpenWhatsApp: () => void;
}

export const EditorScreen: React.FC<EditorScreenProps> = ({
  media,
  packs,
  onBack,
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
  });

  const badgeLabel = s.autoDetectedTikTok
    ? 'TikTok erkannt'
    : isAnimated
    ? media.kind.toUpperCase()
    : 'Bild';

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <EditorTopBar title={modeLabel(s.mode)} onBack={onBack} onDone={ex.openPreview} />

      <View style={styles.canvasWrap}>
        <CropCanvas
          key={media.uri}
          media={media}
          crop={s.crop}
          aspectLock={s.aspectLock}
          onCommitCrop={s.setCrop}
          cornerRadiusRatio={s.cornerRadiusRatio}
          borderStyle={s.borderStyle}
          borderWidthPx={s.borderWidthPx}
          topText={s.topText}
          bottomText={s.bottomText}
          textSizeScale={s.textSizeScale}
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

      <BottomSheet>
        <ModeBar mode={s.mode} onSelectMode={s.setMode} isAnimated={isAnimated} />
        <View style={styles.toolPanel}>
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
              textSizePreset={s.textSizePreset}
              onSelectTextSize={s.setTextSizePreset}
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
            />
          )}
        </View>
      </BottomSheet>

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
        onDeleteOriginal={ex.deleteOriginal}
        onOpenWhatsApp={onOpenWhatsApp}
        onDoneNextSticker={() => {
          ex.closePreview();
          onBack();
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
  toolPanel: {
    paddingTop: Space.xs,
  },
});
