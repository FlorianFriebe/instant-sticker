import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeft,
  ArrowRight,
  Crop,
  Crosshair,
  Lock,
  Scissors,
  SlidersHorizontal,
  TextT,
  X,
} from 'phosphor-react-native';
import { WaStickerBridge } from '../native/waSticker';
import { Colors, Radii, Space, FontSize, FontWeight } from '../theme';
import type {
  AspectLock,
  BorderStyle,
  CreateStickerResult,
  LoadedMedia,
  NormalizedCrop,
  StickerPackInfo,
  TextSizePreset,
} from '../types';
import { CropCanvas, fitCropToAspectLock } from './CropCanvas';
import { LoopingVideoPreview } from './LoopingVideoPreview';
import { PreviewExportModal } from './PreviewExportModal';
import { VideoTrimmer } from './VideoTrimmer';

type EditorMode = 'crop' | 'style' | 'text' | 'trim';

interface EditorScreenProps {
  media: LoadedMedia;
  packs: StickerPackInfo[];
  onBack: () => void;
  onPacksUpdated: () => Promise<void>;
  onCreatePack: (name: string, animated: boolean) => Promise<void>;
  onOpenWhatsApp: () => void;
}

const FORMAT_OPTIONS: { label: string; value: AspectLock }[] = [
  { label: 'Frei', value: 'free' },
  { label: '1:1', value: '1:1' },
  { label: '4:5', value: '4:5' },
  { label: '16:9', value: '16:9' },
];

const CORNER_OPTIONS: { id: string; value: number; iconRadius: number }[] = [
  { id: 'sharp', value: 0, iconRadius: 0 },
  { id: 'soft', value: 0.06, iconRadius: 2.5 },
  { id: 'tiktok', value: 0.105, iconRadius: 4.5 },
  { id: 'round', value: 0.18, iconRadius: 7 },
  { id: 'pill', value: 0.3, iconRadius: 10 },
];

const BORDER_OPTIONS: { label: string; value: BorderStyle }[] = [
  { label: 'Aus', value: 'none' },
  { label: 'Weiß', value: 'white' },
  { label: 'Schwarz', value: 'black' },
];

const SPEED_OPTIONS: { label: string; value: number }[] = [
  { label: '0.5×', value: 0.5 },
  { label: '1×', value: 1.0 },
  { label: '1.5×', value: 1.5 },
  { label: '2×', value: 2.0 },
];

const TEXT_SIZE_MAP: Record<TextSizePreset, number> = {
  S: 0.8,
  M: 1.0,
  L: 1.3,
};

export const EditorScreen: React.FC<EditorScreenProps> = ({
  media,
  packs,
  onBack,
  onPacksUpdated,
  onCreatePack,
  onOpenWhatsApp,
}) => {
  const isAnimated = media.kind === 'gif' || media.kind === 'video';

  const [mode, setMode] = useState<EditorMode>('crop');
  const [aspectLock, setAspectLock] = useState<AspectLock>('free');
  const [crop, setCrop] = useState<NormalizedCrop>({
    x: 0.03,
    y: 0.09,
    width: 0.94,
    height: 0.79,
  });
  const [autoDetectedTikTok, setAutoDetectedTikTok] = useState(false);

  const [cornerRadiusRatio, setCornerRadiusRatio] = useState<number>(0.105);
  const [borderStyle, setBorderStyle] = useState<BorderStyle>('none');
  const [thickBorder, setThickBorder] = useState(false);

  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');
  const [textSizePreset, setTextSizePreset] = useState<TextSizePreset>('M');

  const [trimStartMs, setTrimStartMs] = useState(0);
  const [trimEndMs, setTrimEndMs] = useState(() =>
    media.durationMs > 0 ? Math.min(media.durationMs, 6500) : 4000
  );
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [scrubMs, setScrubMs] = useState<number | null>(null);
  const [playheadMs, setPlayheadMs] = useState(0);
  const [timelineThumbs, setTimelineThumbs] = useState<string[]>([]);

  // Preview & Export Sheet state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFrames, setPreviewFrames] = useState<string[]>([]);
  const [previewFrameDurationMs, setPreviewFrameDurationMs] = useState(0);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<CreateStickerResult | null>(
    null
  );
  const [originalDeleted, setOriginalDeleted] = useState(false);
  const [selectedEmoji, setSelectedEmoji] = useState('😂');
  const [selectedPackId, setSelectedPackId] = useState<string | null>(
    () => packs.find((p) => p.animated === isAnimated)?.identifier ?? null
  );

  // Run Smart Auto-Crop once when media opens (detects TikTok sticker preview sheets!)
  useEffect(() => {
    let active = true;
    WaStickerBridge.detectSmartCrop(media.uri, media.kind)
      .then((res) => {
        if (!active) return;
        setCrop({
          x: res.x,
          y: res.y,
          width: res.width,
          height: res.height,
        });
        setAutoDetectedTikTok(res.detectedTikTokSheet);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [media.uri, media.kind]);

  // Load filmstrip thumbnails for video/gif trimming
  useEffect(() => {
    if (!isAnimated) return;
    let active = true;
    WaStickerBridge.getTimelineThumbnails(media.uri, media.kind, 8)
      .then((thumbs) => {
        if (active) setTimelineThumbs(thumbs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [media.uri, media.kind, isAnimated]);

  const borderWidthPx = borderStyle === 'none' ? 0 : thickBorder ? 16 : 9;
  const textSizeScale = TEXT_SIZE_MAP[textSizePreset];

  const handleSelectAspect = (next: AspectLock) => {
    setAspectLock(next);
    if (next !== 'free') {
      setCrop((prev) =>
        fitCropToAspectLock(prev, media.width, media.height, next)
      );
    }
  };

  const handleRunSmartAutoCrop = async () => {
    const res = await WaStickerBridge.detectSmartCrop(media.uri, media.kind);
    setAspectLock('free');
    setCrop({ x: res.x, y: res.y, width: res.width, height: res.height });
    setAutoDetectedTikTok(res.detectedTikTokSheet);
  };

  const handleOpenPreview = async () => {
    setSaveResult(null);
    setOriginalDeleted(false);
    setPreviewFrames([]);
    setPreviewFrameDurationMs(0);
    setPreviewOpen(true);
    setLoadingPreview(true);
    try {
      const result = await WaStickerBridge.renderStickerPreview(
        media.uri,
        media.kind,
        {
          crop,
          cornerRadiusRatio,
          borderStyle,
          borderWidthPx,
          topText,
          bottomText,
          textSizeScale,
          trimStartMs,
          trimEndMs,
          speedMultiplier,
        }
      );
      setPreviewFrames(result.frames);
      setPreviewFrameDurationMs(result.frameDurationMs);
    } catch (err: any) {
      Alert.alert('Vorschau-Fehler', err?.message ?? String(err));
      setPreviewOpen(false);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSaveSticker = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const targetId =
        selectedPackId ??
        packs.find((p) => p.animated === isAnimated)?.identifier;
      const res = await WaStickerBridge.createAndAddSticker({
        uri: media.uri,
        kind: media.kind,
        crop,
        cornerRadiusRatio,
        borderStyle,
        borderWidthPx,
        topText,
        bottomText,
        textSizeScale,
        trimStartMs,
        trimEndMs,
        speedMultiplier,
        emojis: [selectedEmoji],
        targetPackIdentifier: targetId,
      });
      setSaveResult(res);
      setSelectedPackId(res.packIdentifier);
      await onPacksUpdated();
    } catch (err: any) {
      Alert.alert(
        'Speichern fehlgeschlagen',
        err?.message ?? 'Sticker konnte nicht erstellt werden.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOriginal = async () => {
    try {
      const deleted = await WaStickerBridge.deleteGalleryMedia(media.uri);
      if (deleted) {
        setOriginalDeleted(true);
      }
    } catch (err: any) {
      Alert.alert(
        'Löschen fehlgeschlagen',
        err?.message ?? 'Original konnte nicht gelöscht werden.'
      );
    }
  };

  const canDeleteOriginal = media.uri.startsWith('content://');

  const modes: { id: EditorMode; label: string }[] = isAnimated
    ? [
        { id: 'crop', label: 'Zuschnitt' },
        { id: 'style', label: 'Stil' },
        { id: 'text', label: 'Text' },
        { id: 'trim', label: 'Trimmen' },
      ]
    : [
        { id: 'crop', label: 'Zuschnitt' },
        { id: 'style', label: 'Stil' },
        { id: 'text', label: 'Text' },
      ];

  const renderModeIcon = (id: EditorMode, active: boolean) => {
    const color = active ? Colors.accent : Colors.textSecondary;
    const weight = active ? 'bold' : 'regular';
    switch (id) {
      case 'crop':
        return <Crop size={18} color={color} weight={weight} />;
      case 'style':
        return <SlidersHorizontal size={18} color={color} weight={weight} />;
      case 'text':
        return <TextT size={18} color={color} weight={weight} />;
      case 'trim':
        return <Scissors size={18} color={color} weight={weight} />;
    }
  };

  return (
    <View style={styles.root}>
      {/* Minimal Figma Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.backBtn}>
          <ArrowLeft size={18} color={Colors.textPrimary} weight="regular" />
          <Text style={styles.backText}>Zurück</Text>
        </Pressable>

        <View style={styles.centerBadge}>
          <Text style={styles.centerBadgeText}>
            {autoDetectedTikTok
              ? 'TikTok erkannt'
              : isAnimated
              ? media.kind.toUpperCase()
              : 'Bild'}
          </Text>
        </View>

        <Pressable onPress={handleOpenPreview} style={styles.nextCta}>
          <Text style={styles.nextCtaText}>Vorschau</Text>
          <ArrowRight size={15} color={Colors.accentOn} weight="bold" />
        </Pressable>
      </View>

      {/* 75%+ Dedicated Canvas */}
      <View style={styles.canvasWrap}>
        <CropCanvas
          key={media.uri}
          media={media}
          crop={crop}
          aspectLock={aspectLock}
          onCommitCrop={setCrop}
          cornerRadiusRatio={cornerRadiusRatio}
          borderStyle={borderStyle}
          borderWidthPx={borderWidthPx}
          topText={topText}
          bottomText={bottomText}
          textSizeScale={textSizeScale}
          videoRenderer={
            media.kind === 'video'
              ? (box) => (
                  <LoopingVideoPreview
                    uri={media.uri}
                    startMs={trimStartMs}
                    endMs={trimEndMs}
                    speedMultiplier={speedMultiplier}
                    paused={previewOpen}
                    scrubMs={scrubMs}
                    onProgressMs={setPlayheadMs}
                    box={box}
                  />
                )
              : undefined
          }
        />
      </View>

      {/* Progressive-Disclosure Bottom Tool Dock */}
      <View style={styles.dock}>
        {/* Active Tool Controls */}
        <View style={styles.toolPanel}>
          {mode === 'crop' && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hRow}
            >
              {FORMAT_OPTIONS.map((opt) => {
                const active = aspectLock === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => handleSelectAspect(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    {opt.value !== 'free' && (
                      <Lock
                        size={12}
                        color={active ? Colors.accent : Colors.textSecondary}
                        weight={active ? 'bold' : 'regular'}
                      />
                    )}
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
              <View style={styles.divV} />
              <Pressable onPress={handleRunSmartAutoCrop} style={styles.chip}>
                <Crosshair size={13} color={Colors.accent} weight="bold" />
                <Text style={styles.chipText}>Auto</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setAspectLock('free');
                  setCrop({ x: 0.03, y: 0.1, width: 0.94, height: 0.77 });
                }}
                style={styles.chip}
              >
                <Text style={styles.chipText}>UI ab</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setAspectLock('free');
                  setCrop({ x: 0, y: 0, width: 1, height: 1 });
                }}
                style={styles.chip}
              >
                <Text style={styles.chipText}>Voll</Text>
              </Pressable>
            </ScrollView>
          )}

          {mode === 'style' && (
            <View style={styles.styleStack}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hRow}
              >
                <Text style={styles.subLabel}>Ecken</Text>
                {CORNER_OPTIONS.map((opt) => {
                  const active = Math.abs(cornerRadiusRatio - opt.value) < 0.005;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => setCornerRadiusRatio(opt.value)}
                      style={[styles.cornerIconBtn, active && styles.chipActive]}
                    >
                      <View
                        style={[
                          styles.cornerGlyph,
                          {
                            borderRadius: opt.iconRadius,
                            borderColor: active
                              ? Colors.accent
                              : Colors.textSecondary,
                          },
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hRow}
              >
                <Text style={styles.subLabel}>Rand</Text>
                {BORDER_OPTIONS.map((opt) => {
                  const active = borderStyle === opt.value;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setBorderStyle(opt.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
                {borderStyle !== 'none' && (
                  <Pressable
                    onPress={() => setThickBorder((v) => !v)}
                    style={[styles.chip, thickBorder && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        thickBorder && styles.chipTextActive,
                      ]}
                    >
                      {thickBorder ? 'Dick' : 'Dünn'}
                    </Text>
                  </Pressable>
                )}
              </ScrollView>
            </View>
          )}

          {mode === 'text' && (
            <View style={styles.textPanel}>
              <View style={styles.textInputsRow}>
                <TextInput
                  value={topText}
                  onChangeText={setTopText}
                  placeholder="Text oben…"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.textInput}
                  maxLength={40}
                />
                <TextInput
                  value={bottomText}
                  onChangeText={setBottomText}
                  placeholder="Text unten…"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.textInput}
                  maxLength={40}
                />
              </View>
              <View style={styles.textSizeRow}>
                <Text style={styles.subLabel}>Größe</Text>
                {(['S', 'M', 'L'] as TextSizePreset[]).map((sz) => {
                  const active = textSizePreset === sz;
                  return (
                    <Pressable
                      key={sz}
                      onPress={() => setTextSizePreset(sz)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {sz}
                      </Text>
                    </Pressable>
                  );
                })}
                {(topText.length > 0 || bottomText.length > 0) && (
                  <Pressable
                    onPress={() => {
                      setTopText('');
                      setBottomText('');
                    }}
                    style={[styles.chip, { marginLeft: 'auto' }]}
                  >
                    <X size={13} color={Colors.textSecondary} weight="regular" />
                    <Text style={styles.chipText}>Leeren</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {mode === 'trim' && isAnimated && (
            <View style={styles.trimPanel}>
              {media.durationMs > 500 && (
                <VideoTrimmer
                  durationMs={media.durationMs}
                  startMs={trimStartMs}
                  endMs={trimEndMs}
                  playheadMs={playheadMs}
                  thumbnails={timelineThumbs}
                  onChangeRange={(s, e) => {
                    setTrimStartMs(s);
                    setTrimEndMs(e);
                  }}
                  onScrubChange={setScrubMs}
                />
              )}
              <View style={styles.speedRow}>
                <Text style={styles.subLabel}>Tempo</Text>
                {SPEED_OPTIONS.map((sp) => {
                  const active = speedMultiplier === sp.value;
                  return (
                    <Pressable
                      key={sp.label}
                      onPress={() => setSpeedMultiplier(sp.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {sp.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>

        {/* Bottom Mode Switcher */}
        <View style={styles.modeBar}>
          {modes.map((m) => {
            const active = mode === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => setMode(m.id)}
                style={[styles.modeTab, active && styles.modeTabActive]}
              >
                {renderModeIcon(m.id, active)}
                <Text
                  style={[styles.modeLabel, active && styles.modeLabelActive]}
                >
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Large 512x512 Preview & Export Sheet */}
      <PreviewExportModal
        visible={previewOpen}
        previewFrames={previewFrames}
        previewFrameDurationMs={previewFrameDurationMs}
        loadingPreview={loadingPreview}
        isAnimated={isAnimated}
        packs={packs}
        selectedPackId={selectedPackId}
        selectedEmoji={selectedEmoji}
        saving={saving}
        saveResult={saveResult}
        canDeleteOriginal={canDeleteOriginal}
        originalDeleted={originalDeleted}
        onSelectPack={setSelectedPackId}
        onCreatePack={async (name, animated) => {
          await onCreatePack(name, animated);
        }}
        onSelectEmoji={setSelectedEmoji}
        onBackToEdit={() => setPreviewOpen(false)}
        onSave={handleSaveSticker}
        onDeleteOriginal={handleDeleteOriginal}
        onOpenWhatsApp={onOpenWhatsApp}
        onDoneNextSticker={() => {
          setPreviewOpen(false);
          onBack();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: Space.xs,
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
  },
  centerBadge: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
  },
  centerBadgeText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  nextCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
  },
  nextCtaText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.heavy,
  },
  canvasWrap: {
    flex: 1,
    paddingHorizontal: Space.sm,
    paddingBottom: Space.sm,
  },
  dock: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingTop: 10,
    paddingBottom: 22,
    gap: 10,
  },
  toolPanel: {
    paddingHorizontal: Space.md,
  },
  hRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: Space.sm,
  },
  divV: {
    width: 1,
    height: 18,
    backgroundColor: Colors.border,
    marginHorizontal: 2,
  },
  subLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    textTransform: 'uppercase',
    width: 44,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  cornerIconBtn: {
    width: 38,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerGlyph: {
    width: 18,
    height: 18,
    borderWidth: 2,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  chipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
  styleStack: {
    gap: Space.sm,
  },
  textPanel: {
    gap: Space.sm,
  },
  textInputsRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.bg,
    color: Colors.textPrimary,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: Space.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: FontSize.body,
  },
  textSizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trimPanel: {
    gap: Space.sm,
  },
  speedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modeBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingTop: Space.sm,
    paddingHorizontal: Space.md,
    gap: Space.sm,
  },
  modeTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: Radii.md,
    gap: 3,
  },
  modeTabActive: {
    backgroundColor: Colors.elevated,
  },
  modeLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  modeLabelActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
});
