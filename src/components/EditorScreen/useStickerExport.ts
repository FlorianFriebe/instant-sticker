import { useState } from 'react';
import { Alert } from 'react-native';
import { WaStickerBridge } from '../../native/waSticker';
import type {
  CreateStickerResult,
  LoadedMedia,
  StickerPackInfo,
  StickerStyleConfig,
} from '../../types';

interface UseStickerExportArgs {
  media: LoadedMedia;
  packs: StickerPackInfo[];
  isAnimated: boolean;
  styleConfig: StickerStyleConfig;
  onPacksUpdated: () => Promise<void>;
}

/** State of the 512×512 preview sheet: rendering, target pack, emoji, saving. */
export function useStickerExport({
  media,
  packs,
  isAnimated,
  styleConfig,
  onPacksUpdated,
}: UseStickerExportArgs) {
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

  const openPreview = async () => {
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
        styleConfig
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

  const saveSticker = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const targetId =
        selectedPackId ??
        packs.find((p) => p.animated === isAnimated)?.identifier;
      const res = await WaStickerBridge.createAndAddSticker({
        uri: media.uri,
        kind: media.kind,
        ...styleConfig,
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

  const deleteOriginal = async () => {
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

  return {
    previewOpen,
    closePreview: () => setPreviewOpen(false),
    openPreview,
    previewFrames,
    previewFrameDurationMs,
    loadingPreview,
    saving,
    saveResult,
    saveSticker,
    canDeleteOriginal: media.uri.startsWith('content://'),
    originalDeleted,
    deleteOriginal,
    selectedEmoji,
    setSelectedEmoji,
    selectedPackId,
    setSelectedPackId,
  };
}
