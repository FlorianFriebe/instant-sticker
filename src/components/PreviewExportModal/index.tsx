/** "Weiter": preview of the finished sticker, choice of pack and saving with progress. */
import React, { useState } from 'react';
import { Platform, Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { CaretLeft, House } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { DarkColors, Fonts, FontSize, Space } from '../../theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { CreateStickerResult, Playback, StickerPackInfo } from '../../types';
import { BottomSheet, GlassButton } from '../ui';
import { DiscardDialog } from './DiscardDialog';
import { EmojiPicker } from './EmojiPicker';
import { ExportProgressContent } from './ExportProgressContent';
import { WhatsAppMissingDialog } from '../WhatsAppMissingDialog';
import { PackFullSheet } from './PackFullSheet';
import { TooLargeSheet } from './TooLargeSheet';
import { PackPicker } from './PackPicker';
import { PreviewStage } from './PreviewStage';
import { SaveButton } from './SaveButton';
import { SaveSuccessContent } from './SaveSuccessContent';
import { MAX_STICKERS_PER_PACK } from './packLimits';
import { useFrameLoop } from './useFrameLoop';
import { PageModal } from '../ui/PageModal';

interface PreviewExportModalProps {
  visible: boolean;
  previewFrames: string[];
  previewFrameDurationMs: number;
  loadingPreview: boolean;
  isAnimated: boolean;
  /** "Einmal" holds the last frame in the preview loop. */
  playback: Playback;
  packs: StickerPackInfo[];
  selectedPackId: string | null;
  selectedEmoji: string;
  /** Emoji tags that fit the sticker's text. */
  suggestedEmojis: string[];
  saving: boolean;
  saveResult: CreateStickerResult | null;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  onSelectPack: (packId: string) => void;
  onCreatePack: (name: string, animated: boolean) => void;
  onSelectEmoji: (emoji: string) => void;
  onBackToEdit: () => void;
  onSave: () => void;
  /** "Abbrechen" while an animated sticker is being made. */
  onCancelSave: () => void;
  onDeleteOriginal: () => void;
  onOpenWhatsApp: () => void;
  /** Resolves true once WhatsApp confirms the pack. */
  onActivatePack: (packId: string) => Promise<boolean>;
  onDoneHome: () => void;
  /** "Zum Pack": closes the editor and opens the pack the sticker went into. */
  onDoneOpenPack: (packId: string) => void;
  /** Chosen pack is full: show "Pack voll" with these actions. */
  fullPack: StickerPackInfo | null;
  followUpPackName: string;
  onReplaceInFullPack: (fileName: string) => void;
  onNewPackFromFull: () => void;
  onCloseFullPack: () => void;
  /** "Zu groß": size in KB, current playback length and the two fixes. */
  tooLargeKb: number | null;
  playbackMs: number;
  onShorten: (ratio: number) => void;
  onTrimManually: () => void;
  onCloseTooLarge: () => void;
  whatsAppMissing: boolean;
  onCloseWhatsAppMissing: () => void;
}

const HEADER_BTN = 44;
/** The modal draws under the status bar (edge to edge). */
const STATUS_BAR_INSET = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export const PreviewExportModal: React.FC<PreviewExportModalProps> = ({
  visible,
  previewFrames,
  previewFrameDurationMs,
  loadingPreview,
  isAnimated,
  playback,
  packs,
  selectedPackId,
  selectedEmoji,
  suggestedEmojis,
  saving,
  saveResult,
  canDeleteOriginal,
  originalDeleted,
  onSelectPack,
  onCreatePack,
  onSelectEmoji,
  onBackToEdit,
  onSave,
  onCancelSave,
  onDeleteOriginal,
  onOpenWhatsApp,
  onActivatePack,
  onDoneHome,
  onDoneOpenPack,
  fullPack,
  followUpPackName,
  onReplaceInFullPack,
  onNewPackFromFull,
  onCloseFullPack,
  tooLargeKb,
  playbackMs,
  onShorten,
  onTrimManually,
  onCloseTooLarge,
  whatsAppMissing,
  onCloseWhatsAppMissing,
}) => {
  const { colors, isDark } = useTheme();
  const [creatingPack, setCreatingPack] = useState(false);
  const [newPackName, setNewPackName] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  // "Home" / "Zum Pack": the sheet empties first, then the editor closes a frame later.
  // Closing the modal with its content still in place left a grey ghost of the pack chip on screen.
  const [leaving, setLeaving] = useState(false);
  const leave = (go: () => void) => {
    setLeaving(true);
    requestAnimationFrame(go);
  };
  const activeFrameIdx = useFrameLoop(visible, previewFrames, previewFrameDurationMs, playback === 'once');

  const matchingPacks = packs.filter((p) => p.animated === isAnimated);

  // E3: the pack's sticker count when saving started; the success sheet counts up from it.
  const [countBefore, setCountBefore] = useState(0);
  const [wasSaving, setWasSaving] = useState(saving);
  if (saving !== wasSaving) {
    setWasSaving(saving);
    if (saving) setCountBefore(packs.find((p) => p.identifier === selectedPackId)?.realStickerCount ?? 0);
  }
  const countAfter = Math.min(MAX_STICKERS_PER_PACK, countBefore + 1);
  // The Android preview window inherits the editor's light status bar icons.
  const statusBarBackdrop = !isDark && STATUS_BAR_INSET > 0
    ? <View pointerEvents="none" style={styles.statusBarBackdrop} />
    : null;

  const handleCreate = () => {
    const clean = newPackName.trim();
    if (!clean) return;
    onCreatePack(clean, isAnimated);
    setNewPackName('');
    setCreatingPack(false);
  };

  if (leaving) {
    // Same Modal element as below, so React keeps the window and only drops its content.
    return (
      <PageModal visible={visible}>
        <View style={[styles.root, { backgroundColor: colors.bg }]}>{statusBarBackdrop}</View>
      </PageModal>
    );
  }

  return (
    <PageModal
      visible={visible}
      onRequestClose={
        fullPack ? onCloseFullPack : tooLargeKb !== null ? onCloseTooLarge : onBackToEdit
      }
    >
      <SafeAreaProvider>
        <GestureHandlerRootView style={[styles.root, { backgroundColor: colors.bg }]}>
          {statusBarBackdrop}
          <View style={styles.header}>
            <GlassButton
              icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
              onPress={onBackToEdit}
              accessibilityLabel="Zurück zum Bearbeiten"
              size={HEADER_BTN}
            />
            <Text style={[styles.title, { color: colors.textPrimary }]}>Vorschau</Text>
            <GlassButton
              icon={<House size={20} color={colors.textPrimary} weight="bold" />}
              onPress={() => setConfirmDiscard(true)}
              accessibilityLabel="Zur Startseite"
              size={HEADER_BTN}
            />
          </View>

          <PreviewStage
            frames={previewFrames}
            activeFrameIdx={activeFrameIdx}
            loading={loadingPreview}
            isAnimated={isAnimated}
          />

          <BottomSheet>
            <PackPicker
              packs={matchingPacks}
              isAnimated={isAnimated}
              selectedPackId={selectedPackId}
              onSelectPack={onSelectPack}
              creatingPack={creatingPack}
              onToggleCreating={() => setCreatingPack((v) => !v)}
              newPackName={newPackName}
              onChangeNewPackName={setNewPackName}
              onCreate={handleCreate}
            />
            <EmojiPicker selectedEmoji={selectedEmoji} suggested={suggestedEmojis} onSelectEmoji={onSelectEmoji} />
            <SaveButton busy={saving || saveResult != null} onSave={onSave} />
          </BottomSheet>

          {fullPack && !saving && !saveResult && (
            <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
              <Pressable style={styles.flex} onPress={onCloseFullPack} accessibilityLabel="Schließen" />
              <PackFullSheet
                key={fullPack.identifier}
                pack={fullPack}
                newPackName={followUpPackName}
                onReplace={onReplaceInFullPack}
                onNewPack={onNewPackFromFull}
                onOtherPack={onCloseFullPack}
              />
            </View>
          )}

          {tooLargeKb !== null && !saving && (
            <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
              <Pressable style={styles.flex} onPress={onCloseTooLarge} accessibilityLabel="Schließen" />
              <TooLargeSheet
                sizeKb={tooLargeKb}
                durationMs={playbackMs}
                onShorten={onShorten}
                onTrimManually={onTrimManually}
                onClose={onCloseTooLarge}
              />
            </View>
          )}

          <WhatsAppMissingDialog visible={whatsAppMissing} onClose={onCloseWhatsAppMissing} />

          <DiscardDialog
            visible={confirmDiscard}
            onCancel={() => setConfirmDiscard(false)}
            onDiscard={() => {
              setConfirmDiscard(false);
              leave(onDoneHome);
            }}
          />

          {(saving || saveResult) && (
            <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
              {/* One sheet for all steps: progress, saved, in WhatsApp. */}
              <BottomSheet>
                {saveResult ? (
                  <SaveSuccessContent
                    result={saveResult}
                    countAfter={countAfter}
                    frames={previewFrames}
                    activeFrameIdx={activeFrameIdx}
                    canDeleteOriginal={canDeleteOriginal}
                    originalDeleted={originalDeleted}
                    onOpenWhatsApp={onOpenWhatsApp}
                    onAddToWhatsApp={() => onActivatePack(saveResult.packIdentifier)}
                    onHome={() => leave(onDoneHome)}
                    onOpenPack={() => {
                      const packId = saveResult.packIdentifier;
                      leave(() => onDoneOpenPack(packId));
                    }}
                    onDeleteOriginal={onDeleteOriginal}
                  />
                ) : (
                  <ExportProgressContent
                    isAnimated={isAnimated}
                    frames={previewFrames}
                    activeFrameIdx={activeFrameIdx}
                    onCancel={onCancelSave}
                  />
                )}
              </BottomSheet>
            </View>
          )}
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </PageModal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  statusBarBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: STATUS_BAR_INSET,
    backgroundColor: DarkColors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.md,
    paddingBottom: Space.md,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xl,
  },
  flex: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
});
