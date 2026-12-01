import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeft,
  ArrowSquareOut,
  Check,
  CheckCircle,
  House,
  Trash,
} from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../theme';
import type { CreateStickerResult, StickerPackInfo } from '../types';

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

const EMOJIS = ['😂', '💀', '😭', '🔥', '❤️', '👀'];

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
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (!visible || previewFrames.length <= 1 || previewFrameDurationMs <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % previewFrames.length);
    }, Math.max(33, previewFrameDurationMs));
    return () => clearInterval(timer);
  }, [visible, previewFrames, previewFrameDurationMs]);

  const activeFrameIdx =
    previewFrames.length > 0 ? frameIdx % previewFrames.length : 0;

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

          {/* Large 512x512 Preview Stage (animated loop for GIF/Video!) */}
          <View style={styles.stage}>
            {loadingPreview || previewFrames.length === 0 ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={Colors.accent} size="large" />
                {isAnimated && (
                  <Text style={styles.loadingText}>
                    Rendere animierte Vorschau…
                  </Text>
                )}
              </View>
            ) : (
              <View style={styles.previewStack}>
                {previewFrames.map((uri, i) => (
                  <Image
                    key={`${uri}_${i}`}
                    source={{ uri }}
                    fadeDuration={0}
                    style={[
                      styles.previewImg,
                      styles.previewLayer,
                      { opacity: i === activeFrameIdx ? 1 : 0 },
                    ]}
                    resizeMode="contain"
                  />
                ))}
              </View>
            )}
            <View style={styles.specTag}>
              <Text style={styles.specTagText}>
                512×512 WebP · {isAnimated ? 'Animiert ≤500 KB' : 'Statisch ≤100 KB'}
              </Text>
            </View>
          </View>

          {saveResult ? (
            /* Success State */
            <View style={styles.successBox}>
              <View style={styles.successHeader}>
                <CheckCircle size={22} color={Colors.accent} weight="fill" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.successTitle}>
                    Gespeichert in „{saveResult.packName}“
                  </Text>
                  <Text style={styles.successSub}>
                    {Math.max(1, Math.round(saveResult.sizeBytes / 1024))} KB
                    {saveResult.animated
                      ? ` · ${saveResult.frameCount} Frames`
                      : ''}
                    {saveResult.needsWhatsAppActivation
                      ? ' · In WhatsApp kurz „Hinzufügen“ bestätigen'
                      : ' · Falls in WA nicht sofort sichtbar: kurz Sticker → „+“ tippen'}
                  </Text>
                </View>
              </View>

              <View style={styles.successActions}>
                <Pressable onPress={onOpenWhatsApp} style={styles.waBtn}>
                  <ArrowSquareOut
                    size={16}
                    color={Colors.accentOn}
                    weight="bold"
                  />
                  <Text style={styles.waBtnText}>WhatsApp öffnen</Text>
                </Pressable>
                <Pressable onPress={onDoneNextSticker} style={styles.nextBtn}>
                  <House size={16} color={Colors.textPrimary} weight="bold" />
                  <Text style={styles.nextBtnText}>Fertig</Text>
                </Pressable>
              </View>

              {canDeleteOriginal && (
                <Pressable
                  onPress={onDeleteOriginal}
                  disabled={originalDeleted}
                  style={[
                    styles.deleteOriginalBtn,
                    originalDeleted && { opacity: 0.55 },
                  ]}
                >
                  {originalDeleted ? (
                    <Check size={14} color={Colors.accent} weight="bold" />
                  ) : (
                    <Trash size={14} color={Colors.textSecondary} weight="regular" />
                  )}
                  <Text style={styles.deleteOriginalText}>
                    {originalDeleted
                      ? 'Original aus Galerie entfernt'
                      : 'Original aus Galerie löschen'}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            /* Pack & Emoji Selection + Save CTA */
            <View style={styles.form}>
              <View style={styles.sectionHeader}>
                <Text style={styles.label}>Ziel-Pack</Text>
                <Pressable onPress={() => setCreatingPack((v) => !v)}>
                  <Text style={styles.linkText}>
                    {creatingPack ? 'Abbrechen' : '+ Neues Pack'}
                  </Text>
                </Pressable>
              </View>

              {creatingPack && (
                <View style={styles.createRow}>
                  <TextInput
                    value={newPackName}
                    onChangeText={setNewPackName}
                    placeholder="Pack-Name…"
                    placeholderTextColor={Colors.textMuted}
                    style={styles.input}
                    maxLength={32}
                    autoFocus
                  />
                  <Pressable onPress={handleCreate} style={styles.createOkBtn}>
                    <Text style={styles.createOkText}>Anlegen</Text>
                  </Pressable>
                </View>
              )}

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.packChips}
              >
                {matchingPacks.length === 0 ? (
                  <View style={[styles.packChip, styles.packChipActive]}>
                    <Text style={[styles.packChipText, styles.packChipTextActive]}>
                      {isAnimated ? 'Schnell-GIFs (neu)' : 'Schnell-Sticker (neu)'}
                    </Text>
                  </View>
                ) : (
                  matchingPacks.map((p) => {
                    const active = selectedPackId === p.identifier;
                    return (
                      <Pressable
                        key={p.identifier}
                        onPress={() => onSelectPack(p.identifier)}
                        style={[
                          styles.packChip,
                          active && styles.packChipActive,
                        ]}
                      >
                        <View
                          style={[
                            styles.dot,
                            {
                              backgroundColor: p.addedToWhatsApp
                                ? Colors.accent
                                : Colors.warning,
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.packChipText,
                            active && styles.packChipTextActive,
                          ]}
                        >
                          {p.name} ({p.realStickerCount}/30)
                        </Text>
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>

              <View style={styles.emojiRowWrap}>
                <Text style={styles.label}>Emoji-Tag</Text>
                <View style={styles.emojiRow}>
                  {EMOJIS.map((em) => {
                    const active = selectedEmoji === em;
                    return (
                      <Pressable
                        key={em}
                        onPress={() => onSelectEmoji(em)}
                        style={[
                          styles.emojiBtn,
                          active && styles.emojiBtnActive,
                        ]}
                      >
                        <Text style={styles.emojiChar}>{em}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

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
  stage: {
    height: 256,
    borderRadius: Radii.lg,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    padding: 14,
  },
  previewStack: {
    width: 212,
    height: 212,
    position: 'relative',
  },
  previewImg: {
    width: 212,
    height: 212,
  },
  previewLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  loadingWrap: {
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  specTag: {
    position: 'absolute',
    bottom: 8,
    right: 10,
    backgroundColor: Colors.surface,
    paddingHorizontal: Space.sm,
    paddingVertical: 3,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  specTagText: {
    color: Colors.textSecondary,
    fontSize: FontSize.tiny,
    fontWeight: FontWeight.semibold,
  },
  form: {
    gap: Space.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  linkText: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  createRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.bg,
    color: Colors.textPrimary,
    borderRadius: Radii.md,
    paddingHorizontal: Space.md,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: FontSize.body,
  },
  createOkBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    justifyContent: 'center',
  },
  createOkText: {
    color: Colors.accentOn,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  packChips: {
    gap: Space.sm,
  },
  packChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.elevated,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  packChipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  packChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.semibold,
  },
  packChipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  emojiRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emojiRow: {
    flexDirection: 'row',
    gap: 6,
  },
  emojiBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.sm,
    backgroundColor: Colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  emojiBtnActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentSurface,
  },
  emojiChar: {
    fontSize: FontSize.xl,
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
  successBox: {
    gap: Space.md,
    backgroundColor: Colors.bg,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  successTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  successSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    lineHeight: 17,
    marginTop: 2,
  },
  successActions: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  waBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingVertical: Space.md,
    borderRadius: Radii.md,
  },
  waBtnText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.heavy,
  },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Space.md,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnText: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  deleteOriginalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.surface,
  },
  deleteOriginalText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
});
