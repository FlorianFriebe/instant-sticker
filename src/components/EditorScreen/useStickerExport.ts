import { useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { warnAboutStickerSound } from '../../app/stickerSoundWarning';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import { WaStickerBridge } from '../../native/waSticker';
import { suggestEmojis } from '../../emoji/emojiKeywords';
import { isPackFull, nextPackName } from '../PreviewExportModal/packLimits';
import { lastUsedPack, targetPack } from '../PreviewExportModal/targetPack';
import { findNewPack } from '../PacksTab/packSelection';
import type {
  CreateStickerResult,
  EditorDraft,
  LoadedMedia,
  StickerPackInfo,
  StickerStyleConfig,
} from '../../types';
import { errorMessage } from '../../errorMessage';
import { showDialog, showError } from '../ui/appDialog';

/** True when the export stopped because of "Abbrechen". */
function wasCancelled(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'EXPORT_CANCELLED';
}

/** KB from a STICKER_TOO_LARGE rejection of createAndAddSticker, else null. */
function tooLargeSizeKb(err: unknown): number | null {
  if (typeof err !== 'object' || err === null) return null;
  const e = err as { code?: string; userInfo?: { sizeKb?: number } | null };
  if (e.code !== 'STICKER_TOO_LARGE') return null;
  return e.userInfo?.sizeKb ?? 0;
}

/** True when the phone had too little free space to save (Kotlin STORAGE_LOW). */
export function isStorageLow(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === 'STORAGE_LOW';
}

/** "Speicher fast voll": what happened and a way to Android's storage page. */
function alertStorageLow(err: unknown) {
  showDialog({
    title: 'Speicher fast voll',
    message: errorMessage(err),
    tone: 'error',
    buttons: [
      {
        label: 'Speicher öffnen',
        onPress: () => {
          Linking.sendIntent('android.settings.INTERNAL_STORAGE_SETTINGS').catch(() => {});
        },
      },
      { label: 'OK', kind: 'secondary' },
    ],
  });
}

const DEFAULT_EMOJI = '😂';

/** Tags saved with the sticker: the chosen one first, then other suggestions, at most 3 (WhatsApp). */
export function stickerEmojis(chosen: string, suggested: string[]): string[] {
  return [chosen, ...suggested.filter((e) => e !== chosen)].slice(0, 3);
}

interface UseStickerExportArgs {
  media: LoadedMedia;
  /** Gallery item the editor was opened with ("Original löschen"); differs from `media` after "Drehen". */
  originalUri: string;
  editorId: string;
  packs: StickerPackInfo[];
  isAnimated: boolean;
  styleConfig: StickerStyleConfig;
  onPacksUpdated: () => Promise<void>;
  /** Pack to save into first (sticker started from a pack's "+ Neu"), if its type fits. */
  preferredPackId?: string | null;
  /** Editor state kept with the saved sticker, so it can be edited again later. */
  project: EditorDraft;
  /** "Bearbeiten" of a pack sticker: saving into `preferredPackId` replaces this sticker. */
  replaceFileName?: string | null;
  /** "Ton" (#344): the built sound for the sticker, or null for none. */
  soundForSave?: () => Promise<string | null>;
}

/** State of the 512×512 preview sheet: rendering, target pack, emoji, saving. */
export function useStickerExport({
  media,
  originalUri,
  editorId,
  packs,
  isAnimated,
  styleConfig,
  onPacksUpdated,
  preferredPackId,
  project,
  replaceFileName,
  soundForSave,
}: UseStickerExportArgs) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFrames, setPreviewFrames] = useState<string[]>([]);
  const [previewFrameDurationMs, setPreviewFrameDurationMs] = useState(0);
  const [previewFrameDurationsMs, setPreviewFrameDurationsMs] = useState<number[]>();
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const [saveResult, setSaveResult] = useState<CreateStickerResult | null>(
    null
  );
  const [originalDeleted, setOriginalDeleted] = useState(false);
  /** Emoji the user tapped; until then the first one suggested from the sticker's text. */
  const [pickedEmoji, setPickedEmoji] = useState<string | null>(null);
  const suggestedEmojis = suggestEmojis(styleConfig.texts.map((t) => t.text).join(' '));
  const selectedEmoji = pickedEmoji ?? suggestedEmojis[0] ?? DEFAULT_EMOJI;
  /** Size in KB when the animated sticker is over WhatsApp's limit ("Zu groß"). */
  const [tooLargeKb, setTooLargeKb] = useState<number | null>(null);
  const [whatsAppMissing, setWhatsAppMissing] = useState(false);
  /** Set when the chosen pack already holds 30 stickers ("Pack voll"). */
  const [fullPack, setFullPack] = useState<StickerPackInfo | null>(null);
  /** Pack the user tapped (or the last save went into); until then the suggested one (#422). */
  const [pickedPackId, setPickedPackId] = useState<string | null>(null);
  const ofKind = (id: string | null | undefined) =>
    packs.find((p) => p.identifier === id && p.animated === isAnimated);
  const selectedPackId =
    (
      ofKind(pickedPackId) ??
      // "Bearbeiten": the sticker goes back into its own place, even in a full pack.
      (replaceFileName ? ofKind(preferredPackId) : undefined) ??
      targetPack(packs, { animated: isAnimated, preferredId: preferredPackId }) ??
      // Every pack is full: saving then offers to replace a sticker or start a new pack.
      lastUsedPack(packs, isAnimated)
    )?.identifier ?? null;

  // Leaving the editor stops a sticker still being prepared in the background.
  useEffect(() => () => {
    WaStickerBridge.discardPreparedSticker().catch(() => {});
  }, []);

  const openPreview = async () => {
    setSaveResult(null);
    setOriginalDeleted(false);
    setPreviewFrames([]);
    setPreviewFrameDurationMs(0);
    setPreviewFrameDurationsMs(undefined);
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
      setPreviewFrameDurationsMs(result.frameDurationsMs);
      // Make the real sticker while pack and emoji are chosen, so "Speichern" is quick.
      WaStickerBridge.prepareSticker({ uri: media.uri, kind: media.kind, ...styleConfig }).catch(() => {});
    } catch (err: unknown) {
      showError('Vorschau-Fehler', err);
      setPreviewOpen(false);
    } finally {
      setLoadingPreview(false);
    }
  };

  const save = async (opts: { targetId?: string; replaceFileName?: string } = {}) => {
    if (saveInFlight.current) return;
    saveInFlight.current = true;
    setSaving(true);
    const startedAt = Date.now();
    try {
      const targetId = opts.targetId ?? selectedPackId ?? undefined;
      // Do not replace a saved sticker with a silent one if making its selected sound fails.
      const soundUri = (await soundForSave?.()) ?? undefined;
      const res = await WaStickerBridge.createAndAddSticker({
        uri: media.uri,
        kind: media.kind,
        ...styleConfig,
        emojis: stickerEmojis(selectedEmoji, suggestedEmojis),
        targetPackIdentifier: targetId,
        replaceFileName: opts.replaceFileName,
        editorDraftId: editorId,
        projectJson: JSON.stringify(project),
        soundUri,
      });
      // Let the progress ring finish where people can see it.
      const left = Motion.minProgressMs - (Date.now() - startedAt);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
      setSaveResult(res);
      haptic('success');
      setPickedPackId(res.packIdentifier);
      await onPacksUpdated();
      if (soundUri) await warnAboutStickerSound(res.packIdentifier);
      if (!(await WaStickerBridge.isWhatsAppInstalled())) setWhatsAppMissing(true);
    } catch (err: unknown) {
      const tooLarge = tooLargeSizeKb(err);
      if (wasCancelled(err)) {
        // "Abbrechen": back to the preview, nothing saved.
      } else if (tooLarge !== null) {
        setTooLargeKb(tooLarge);
      } else if (isStorageLow(err)) {
        alertStorageLow(err);
      } else {
        showError(
          'Speichern fehlgeschlagen',
          err instanceof Error && err.message ? err.message : 'Sticker konnte nicht erstellt werden.'
        );
      }
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  };

  /** "Abbrechen" while an animated sticker is being made. */
  const cancelSave = () => {
    WaStickerBridge.cancelStickerExport().catch(() => {});
  };

  const saveSticker = async () => {
    // A re-edited pack sticker takes its own place again (a full pack does not matter then).
    if (replaceFileName && selectedPackId === preferredPackId) {
      await save({ targetId: selectedPackId ?? undefined, replaceFileName });
      return;
    }
    const target = packs.find((p) => p.identifier === selectedPackId);
    if (target && target.animated === isAnimated && isPackFull(target)) {
      setFullPack(target);
      return;
    }
    await save();
  };

  /** "Pack voll" → "Ersetzen": the new sticker takes the place of `fileName`. */
  const replaceAndSave = async (fileName: string) => {
    if (!fullPack) return;
    const packId = fullPack.identifier;
    setFullPack(null);
    await save({ targetId: packId, replaceFileName: fileName });
  };

  const followUpPackName = fullPack
    ? nextPackName(fullPack.name, packs.map((p) => p.name))
    : '';

  /** Pack with room to go on in instead of the full one. */
  const followUpPack = fullPack
    ? (targetPack(packs, { animated: isAnimated, preferredId: fullPack.identifier }) ?? null)
    : null;

  /** "Pack voll" → "Weiter in …": saves into the pack that still has room. */
  const saveInFollowUp = async () => {
    if (!followUpPack) return;
    setFullPack(null);
    setPickedPackId(followUpPack.identifier);
    await save({ targetId: followUpPack.identifier });
  };

  /** Creates a pack for this kind of sticker and selects it. */
  const createPack = async (name: string): Promise<StickerPackInfo | undefined> => {
    const created = findNewPack(packs, await WaStickerBridge.createPack(name, isAnimated), name, isAnimated);
    await onPacksUpdated();
    if (created) setPickedPackId(created.identifier);
    return created;
  };

  /** "Neues Pack" in the pack choice. */
  const addPack = async (name: string) => {
    try {
      await createPack(name);
    } catch (err: unknown) {
      showError('Pack anlegen fehlgeschlagen', err);
    }
  };

  /** "Pack voll" → new pack "<Name> 2" that starts with this sticker. */
  const newPackAndSave = async () => {
    if (!fullPack) return;
    const name = followUpPackName;
    setFullPack(null);
    try {
      const created = await createPack(name);
      if (!created) throw new Error('Das neue Pack wurde nicht gefunden.');
      await save({ targetId: created.identifier });
    } catch (err: unknown) {
      showError('Pack anlegen fehlgeschlagen', err);
    }
  };

  const deleteOriginal = async () => {
    try {
      const deleted = await WaStickerBridge.deleteGalleryMedia(originalUri);
      if (deleted) {
        setOriginalDeleted(true);
      }
    } catch (err: unknown) {
      showError(
        'Löschen fehlgeschlagen',
        err instanceof Error && err.message ? err.message : 'Original konnte nicht gelöscht werden.'
      );
    }
  };

  return {
    previewOpen,
    closePreview: () => {
      setPreviewOpen(false);
      WaStickerBridge.discardPreparedSticker().catch(() => {});
    },
    openPreview,
    previewFrames,
    previewFrameDurationMs,
    previewFrameDurationsMs,
    loadingPreview,
    saving,
    saveResult,
    saveSticker,
    cancelSave,
    canDeleteOriginal: originalUri.startsWith('content://'),
    originalDeleted,
    deleteOriginal,
    selectedEmoji,
    suggestedEmojis,
    setSelectedEmoji: setPickedEmoji,
    selectedPackId,
    setSelectedPackId: setPickedPackId,
    addPack,
    tooLargeKb,
    closeTooLarge: () => setTooLargeKb(null),
    whatsAppMissing,
    closeWhatsAppMissing: () => setWhatsAppMissing(false),
    fullPack,
    followUpPackName,
    followUpPack,
    saveInFollowUp,
    closeFullPack: () => setFullPack(null),
    replaceAndSave,
    newPackAndSave,
  };
}

export type StickerExport = ReturnType<typeof useStickerExport>;
