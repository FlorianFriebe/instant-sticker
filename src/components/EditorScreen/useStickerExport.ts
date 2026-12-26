import { useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { warnAboutStickerSound } from '../../app/stickerSoundWarning';
import { haptic } from '../../motion';
import { Motion } from '../../theme';
import { WaStickerBridge } from '../../native/waSticker';
import { suggestEmojis } from '../../emoji/emojiKeywords';
import { isPackFull } from '../PreviewExportModal/packLimits';
import { saveTarget, targetPack } from '../PreviewExportModal/targetPack';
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

/** Pack a save goes into, as it was before the save. */
export interface SavingInto {
  /** Null while the first pack of a kind is still to be made. */
  pack: StickerPackInfo | null;
  name: string;
  countBefore: number;
  /** The sticker takes the place of another one, so the count stays. */
  replaces: boolean;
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
  /** The sticker as it was when saving began is in its pack. */
  onStored?: () => void;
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
  onStored,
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
  /** Full pack the user tapped ("… ist voll"); the sticker goes into the next one instead. */
  const [tappedFullId, setTappedFullId] = useState<string | null>(null);
  /** Pack the user tapped (or the last save went into); until then the suggested one (#422). */
  const [pickedPackId, setPickedPackId] = useState<string | null>(null);
  /** Where the running or last save goes: pack, sticker count before it, and whether it takes a sticker's place. */
  const [savingInto, setSavingInto] = useState<SavingInto | null>(null);
  // "Bearbeiten": the sticker goes back into its own place, even in a full pack.
  // The same goes for a sticker saved a moment ago: "Zurück" and saving again must not make a second one.
  const [savedAs, setSavedAs] = useState<{ packId: string; fileName: string } | null>(null);
  const ownFileName = savedAs?.fileName ?? replaceFileName ?? null;
  const ownPackId = savedAs?.packId ?? (replaceFileName ? (preferredPackId ?? null) : null);
  const target = saveTarget(packs, {
    animated: isAnimated,
    pickedId: tappedFullId ?? pickedPackId,
    preferredId: preferredPackId,
    ownPackId,
  });
  const selectedPackId = target.pack?.identifier ?? null;

  // Leaving the editor stops a sticker still being prepared in the background.
  useEffect(() => () => {
    WaStickerBridge.discardPreparedSticker().catch(() => {});
  }, []);

  const openPreview = async () => {
    setSaveResult(null);
    setSavingInto(null);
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
      showError('Vorschau nicht erstellt', err, 'Deine Bearbeitung ist noch da. Versuch es nochmal.');
      setPreviewOpen(false);
    } finally {
      setLoadingPreview(false);
    }
  };

  const save = async (opts: { pack?: StickerPackInfo; replaceFileName?: string }) => {
    if (saveInFlight.current) return;
    saveInFlight.current = true;
    setSavingInto({
      pack: opts.pack ?? null,
      name: opts.pack?.name ?? target.name,
      countBefore: opts.pack?.realStickerCount ?? 0,
      replaces: opts.replaceFileName != null,
    });
    setSaving(true);
    const startedAt = Date.now();
    try {
      // Do not replace a saved sticker with a silent one if making its selected sound fails.
      const soundUri = (await soundForSave?.()) ?? undefined;
      const res = await WaStickerBridge.createAndAddSticker({
        uri: media.uri,
        kind: media.kind,
        ...styleConfig,
        emojis: stickerEmojis(selectedEmoji, suggestedEmojis),
        targetPackIdentifier: opts.pack?.identifier,
        replaceFileName: opts.replaceFileName,
        editorDraftId: editorId,
        projectJson: JSON.stringify(project),
        soundUri,
      });
      // Let the first ring of the dot matrix reach the edge.
      const left = Motion.minProgressMs - (Date.now() - startedAt);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
      setSaveResult(res);
      setSavedAs({ packId: res.packIdentifier, fileName: res.stickerFileName });
      onStored?.();
      haptic('success');
      setPickedPackId(res.packIdentifier);
      setTappedFullId(null);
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

  /** The big button: into the chosen pack, or into a new one when none has room. */
  const saveSticker = async () => {
    const { pack } = target;
    if (pack) {
      // A re-edited pack sticker takes its own place again.
      const replaces = pack.identifier === ownPackId ? (ownFileName ?? undefined) : undefined;
      await save({ pack, replaceFileName: replaces });
      return;
    }
    // The very first pack of a kind is made by the save itself.
    if (!target.fullPack) {
      await save({});
      return;
    }
    try {
      const created = await createPack(target.name);
      if (!created) throw new Error('Das neue Pack wurde nicht gefunden.');
      await save({ pack: created });
    } catch (err: unknown) {
      showError('Pack anlegen fehlgeschlagen', err);
    }
  };

  /** "… ist voll" → "Ersetzen": the new sticker takes the place of `fileName`. */
  const replaceAndSave = async (fileName: string) => {
    if (target.fullPack) await save({ pack: target.fullPack, replaceFileName: fileName });
  };

  /** A tap on a full pack chooses the one the sticker can go on in. */
  const pickPack = (packId: string) => {
    const pack = packs.find((p) => p.identifier === packId);
    if (pack && isPackFull(pack) && packId !== ownPackId) {
      setTappedFullId(packId);
    } else {
      setTappedFullId(null);
      setPickedPackId(packId);
    }
  };

  /** Creates a pack for this kind of sticker and selects it. */
  const createPack = async (name: string): Promise<StickerPackInfo | undefined> => {
    const created = findNewPack(packs, await WaStickerBridge.createPack(name, isAnimated), name, isAnimated);
    await onPacksUpdated();
    if (created) {
      setTappedFullId(null);
      setPickedPackId(created.identifier);
    }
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
    pickPack,
    addPack,
    tooLargeKb,
    closeTooLarge: () => setTooLargeKb(null),
    whatsAppMissing,
    closeWhatsAppMissing: () => setWhatsAppMissing(false),
    target,
    ownPackId,
    /** The sticker the next save takes the place of, or null. */
    replacesFileName: selectedPackId !== null && selectedPackId === ownPackId ? ownFileName : null,
    suggestedPackId: targetPack(packs, { animated: isAnimated, preferredId: preferredPackId })?.identifier ?? null,
    savingInto,
    replaceAndSave,
  };
}

export type StickerExport = ReturnType<typeof useStickerExport>;
