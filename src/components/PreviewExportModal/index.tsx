import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ArrowLeft, Check } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { CreateStickerResult, StickerPackInfo } from '../../types';
import { EmojiPicker } from './EmojiPicker';
import { PackPicker } from './PackPicker';
import { PreviewStage } from './PreviewStage';
import { SaveSuccessPanel } from './SaveSuccessPanel';
import { useFrameLoop } from './useFrameLoop';

interface PreviewExportModalProps {
  visible: boolean;
  previewFrames: string[];
  previewFrameDurationMs: number;
  loadingPreview: boolean;
  isAnimated: boolean;
  packs: StickerPackInfo[];
  selectedPackId: string | null;
  selectedEmoji: string;
  saving: boolean;
  saveResult: CreateStickerResult | null;
  canDeleteOriginal: boolean;
  originalDeleted: boolean;
  onSelectPack: (packId: string) => void;
  onCreatePack: (name: string, animated: boolean) => void;
  onSelectEmoji: (emoji: string) => void;
  onBackToEdit: () => void;
  onSave: () => void;
  onDeleteOriginal: () => void;
  onOpenWhatsApp: () => void;
  onDoneNextSticker: () => void;
}

export const PreviewExportModal: React.FC<PreviewExportModalProps> = ({
  visible,
  previewFrames,
  previewFrameDurationMs,
  loadingPreview,
  isAnimated,
  packs,
  selectedPackId,
  selectedEmoji,
  saving,
  saveResult,
  canDeleteOriginal,
  originalDeleted,
  onSelectPack,
  onCreatePack,
  onSelectEmoji,
  onBackToEdit,
  onSave,
  onDeleteOriginal,
  onOpenWhatsApp,
  onDoneNextSticker,
}) => {
  const [creatingPack, setCreatingPack] = useState(false);
  const [newPackName, setNewPackName] = useState('');
  const activeFrameIdx = useFrameLoop(
    visible,
    previewFrames,
    previewFrameDurationMs
  );

  const matchingPacks = packs.filter((p) => p.animated === isAnimated);

  const handleCreate = () => {
    const clean = newPackName.trim();
    if (!clean) return;
    onCreatePack(clean, isAnimated);
    setNewPackName('');
    setCreatingPack(false);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onBackToEdit}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={onBackToEdit} style={styles.backBtn}>
              <ArrowLeft size={16} color={Colors.textPrimary} weight="regular" />
              <Text style={styles.backText}>Bearbeiten</Text>
            </Pressable>
            <Text style={styles.title}>
              {isAnimated ? 'GIF-Vorschau' : 'Sticker-Vorschau'}
            </Text>
            <View style={{ width: 84 }} />
          </View>

          <PreviewStage
            frames={previewFrames}
            activeFrameIdx={activeFrameIdx}
            loading={loadingPreview}
            isAnimated={isAnimated}
          />

          {saveResult ? (
            <SaveSuccessPanel
              result={saveResult}
              canDeleteOriginal={canDeleteOriginal}
              originalDeleted={originalDeleted}
              onOpenWhatsApp={onOpenWhatsApp}
              onDone={onDoneNextSticker}
              onDeleteOriginal={onDeleteOriginal}
            />
          ) : (
            /* Pack & Emoji Selection + Save CTA */
            <View style={styles.form}>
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

              <EmojiPicker
                selectedEmoji={selectedEmoji}
                onSelectEmoji={onSelectEmoji}
              />

              <Pressable
                onPress={onSave}
                disabled={saving}
                style={({ pressed }) => [
                  styles.saveCta,
                  saving && { opacity: 0.65 },
                  pressed && !saving && { opacity: 0.9 },
                ]}
              >
                {saving ? (
                  <View style={styles.ctaInner}>
                    <ActivityIndicator color={Colors.accentOn} size="small" />
                    <Text style={styles.saveCtaText}>
                      {isAnimated
                        ? 'Kodiere animiertes WebP…'
                        : 'Speichere Sticker…'}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.ctaInner}>
                    <Check size={17} color={Colors.accentOn} weight="bold" />
                    <Text style={styles.saveCtaText}>In WhatsApp speichern</Text>
                  </View>
                )}
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.backdropStrong,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: Space.lg,
    paddingBottom: 28,
    borderTopWidth: 1,
    borderColor: Colors.border,
    gap: Space.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    width: 96,
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
  },
  form: {
    gap: Space.md,
  },
  saveCta: {
    backgroundColor: Colors.accent,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  saveCtaText: {
    color: Colors.accentOn,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.heavy,
  },
});
