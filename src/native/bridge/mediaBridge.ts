/** Media in and out: shared/gallery media, smart crop, cut-out, previews, capture inbox, sticker export. */
import type {
  FrameCutoutOptions,
  CreateStickerInput,
  CreateStickerResult,
  GalleryDateRange,
  GalleryFilter,
  GalleryPageResult,
  LoadedMedia,
  MediaAccess,
  MemeTextItem,
  MemeTextLayout,
  PreviewRenderResult,
  LoopRange,
  NormalizedCrop,
  SmartCropResult,
  CropEdgeLines,
  CornerFill,
  CornerFillPreview,
  StickerStyleConfig,
  StripFrame,
  SubjectCutoutResult,
  CutoutRecipe,
} from '../../types';
import { NativeWaSticker, requireNative, type NativeStickerJob } from './nativeModule';
import { styleOptions, nativeMemeText } from './nativeStyle';

/** Longer side (px) of a cut-out picture while painting and in the sticker (`CutoutSource.FULL_SIDE` in Kotlin). */
const CUTOUT_QUICK_SIDE = 1024;
const CUTOUT_FULL_SIDE = 2048;

/** What a sticker looks like and which media it comes from (no pack, no emojis). */
export type StickerJobInput = Omit<
  CreateStickerInput,
  'emojis' | 'targetPackIdentifier' | 'replaceFileName' | 'editorDraftId' | 'projectJson' | 'soundUri'
>;

/** The flat options native code reads for one sticker; the same for preparing and saving. */
function stickerJob(input: StickerJobInput): NativeStickerJob {
  return {
    uri: input.cutoutUri ?? input.uri,
    kind: input.kind,
    cropX: input.crop.x,
    cropY: input.crop.y,
    cropWidth: input.crop.width,
    cropHeight: input.crop.height,
    cornerRadiusRatio: input.cornerRadiusRatio,
    borderStyle: input.borderStyle,
    borderWidthPx: input.borderWidthPx,
    ...styleOptions(input),
    trimStartMs: Math.round(input.trimStartMs),
    trimEndMs: Math.round(input.trimEndMs),
    speedMultiplier: input.speedMultiplier,
    tempoPoints: input.tempoPoints ?? [],
    playback: input.playback,
    reverse: input.reverse === true,
    frameDrops: input.frameDrops ?? [],
    frameHolds: input.frameHolds ?? [],
    frameFactors: input.frameFactors ?? [],
  };
}

export const mediaBridge = {
  async getInitialSharedMedia(): Promise<LoadedMedia | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getInitialSharedMedia();
  },

  async clearSharedMedia(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.clearSharedMedia();
  },

  /** Why the last shared, dropped or caught file could not be opened; read once, then null. */
  async takeSharedMediaError(): Promise<string | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.takeSharedMediaError();
  },

  async requestMediaPermissions(): Promise<boolean> {
    if (!NativeWaSticker) return false;
    return NativeWaSticker.requestMediaPermissions();
  },

  /** What Android allows right now, without asking. */
  async getMediaAccess(): Promise<MediaAccess> {
    if (!NativeWaSticker) return 'none';
    return NativeWaSticker.getMediaAccess();
  },

  /** Shows Android's photo dialog again, to get from single photos to all. */
  async requestAllMedia(): Promise<MediaAccess> {
    if (!NativeWaSticker) return 'none';
    return NativeWaSticker.requestAllMedia();
  },

  async getLatestGalleryMedia(): Promise<LoadedMedia | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getLatestGalleryMedia();
  },

  async getGalleryMediaPage(
    filter: GalleryFilter,
    sortAsc: boolean,
    limit: number,
    offset: number,
    range: GalleryDateRange | null = null,
    fileNameQuery = ''
  ): Promise<GalleryPageResult> {
    if (!NativeWaSticker) return { items: [], hasMore: false };
    return NativeWaSticker.getGalleryMediaPage(filter, sortAsc, limit, offset, range?.fromSec ?? 0, range?.toSec ?? 0, fileNameQuery);
  },

  /** Small cached tile per gallery uri (Android's thumbnail), "" where there is none. */
  async getGalleryThumbnails(uris: string[]): Promise<string[]> {
    if (!NativeWaSticker || uris.length === 0) return uris.map(() => '');
    return NativeWaSticker.getGalleryThumbnails(uris);
  },

  async detectSmartCrop(uri: string, kind: string): Promise<SmartCropResult> {
    if (!NativeWaSticker) {
      return { x: 0, y: 0, width: 1, height: 1, detectedTikTokSheet: false };
    }
    return NativeWaSticker.detectSmartCrop(uri, kind);
  },

  async findCropEdges(uri: string, kind: string, atMs: number): Promise<CropEdgeLines> {
    return NativeWaSticker?.findCropEdges(uri, kind, atMs) ?? { x: [], y: [] };
  },

  async getCropLoupeFrame(uri: string, kind: string, atMs: number): Promise<string | null> {
    return NativeWaSticker?.getCropLoupeFrame(uri, kind, atMs) ?? null;
  },

  /** "Start und Ende erkennen": one loop of the GIF inside `crop` of a screen recording or GIF file from `fromMs` on, or null. */
  async detectLoop(uri: string, crop: NormalizedCrop, fromMs = 0): Promise<LoopRange | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.detectLoop(uri, crop, fromMs);
  },

  /**
   * "Tippe aufs GIF": the frame around the tapped point (x, y from 0 to 1 on the
   * media; videos use the frame at `atMs`). Null when nothing stands out there.
   */
  async detectCropAtPoint(uri: string, kind: string, x: number, y: number, atMs: number): Promise<SmartCropResult | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.detectCropAtPoint(uri, kind, x, y, atMs);
  },

  /** "Freistellen" (ML Kit, on device). Rejects with a German message when unavailable. */
  /**
   * One meme text drawn like the export, with its size and line breaks. `aspect` is the
   * width/height of the cropped image, `pixelWidth` its width on screen in px.
   */
  async layoutMemeText(item: MemeTextItem, aspect: number, pixelWidth: number): Promise<MemeTextLayout> {
    return requireNative().layoutMemeText({ ...nativeMemeText(item), aspect, pixelWidth });
  },

  /** One frame of a video, or a quick search inside `crop`: everything found in one picture. */
  async segmentSubject(uri: string, options: { accuracy: FrameCutoutOptions['accuracy']; crop: NormalizedCrop | null }): Promise<SubjectCutoutResult> {
    return requireNative().segmentSubject(uri, options);
  },

  /** A photo: every subject on its own, and all of them finished with "Glätte" `smooth`. */
  async findSubjects(uri: string, smooth: number): Promise<SubjectCutoutResult> {
    return requireNative().segmentSubject(uri, { smooth });
  },

  /** Builds a cut-out picture (PNG uri): small and quick while editing, `full` for the sticker. */
  async refineCutout(recipe: CutoutRecipe, full: boolean): Promise<string> {
    const res = await requireNative().refineCutout({ ...recipe, maxSide: full ? CUTOUT_FULL_SIDE : CUTOUT_QUICK_SIDE });
    return res.cutoutUri;
  },

  async renderStickerPreview(
    uri: string,
    kind: string,
    cfg: StickerStyleConfig
  ): Promise<PreviewRenderResult> {
    return requireNative().renderStickerPreview({
      uri: cfg.cutoutUri ?? uri,
      kind,
      cropX: cfg.crop.x,
      cropY: cfg.crop.y,
      cropWidth: cfg.crop.width,
      cropHeight: cfg.crop.height,
      cornerRadiusRatio: cfg.cornerRadiusRatio,
      borderStyle: cfg.borderStyle,
      borderWidthPx: cfg.borderWidthPx,
      ...styleOptions(cfg),
      trimStartMs: Math.round(cfg.trimStartMs),
      trimEndMs: Math.round(cfg.trimEndMs),
      speedMultiplier: cfg.speedMultiplier,
      tempoPoints: cfg.tempoPoints ?? [],
      playback: cfg.playback,
      reverse: cfg.reverse === true,
      frameDrops: cfg.frameDrops ?? [],
      frameHolds: cfg.frameHolds ?? [],
      frameFactors: cfg.frameFactors ?? [],
    });
  },

  /** "Trimmen → Frames": every frame of the range; empty outside Android or when unreadable. */
  async getFrameStrip(uri: string, kind: string, startMs: number, endMs: number): Promise<StripFrame[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getFrameStrip(uri, kind, Math.round(startMs), Math.round(endMs));
  },

  async getTimelineThumbnails(
    uri: string,
    kind: string,
    count = 8
  ): Promise<string[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getTimelineThumbnails(uri, kind, count);
  },

  async getCapturedInbox(): Promise<LoadedMedia[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getCapturedInbox();
  },

  async removeCapturedItem(uri: string): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.removeCapturedItem(uri);
  },

  /** Puts a shared picture under "Aufnahmen" and answers with it at the place it is kept. */
  async keepCapturedItem(media: LoadedMedia): Promise<LoadedMedia> {
    return { ...media, uri: await requireNative().keepCapturedItem(media.uri, media.mimeType) };
  },

  async clearCapturedInbox(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.clearCapturedInbox();
  },

  async pickMedia(): Promise<LoadedMedia | null> {
    return requireNative().pickMedia();
  },

  /** "Als Animation": photos (in this order) as one animated source for the editor. */
  async createSlideshow(uris: string[]): Promise<LoadedMedia> {
    return requireNative().createSlideshow(uris);
  },

  /** "Foto aufnehmen": the phone's camera app; null when no photo was taken. */
  async takePhoto(): Promise<LoadedMedia | null> {
    return requireNative().takePhoto();
  },

  async inspectMedia(uri: string): Promise<LoadedMedia> {
    return requireNative().inspectMedia(uri);
  },

  /** "Nur Text": an empty, transparent 512×512 canvas; opens in the editor as a text sticker. */
  async createTextCanvas(): Promise<LoadedMedia> {
    const media = await requireNative().createTextCanvas();
    return { ...media, textOnly: true };
  },

  /** Gallery multi-select: puts these media in the Sticker-Magnet inbox (oldest last). */
  async queueInInbox(uris: string[]): Promise<boolean> {
    return requireNative().queueInInbox(uris);
  },

  /** "Aus Zwischenablage": the copied image, GIF or video, or null. */
  async getClipboardMedia(): Promise<LoadedMedia | null> {
    return requireNative().getClipboardMedia();
  },

  /** "Als Standbild": the frame at `atMs` of a video or GIF as a PNG photo. */
  async extractStillFrame(uri: string, kind: string, atMs: number): Promise<LoadedMedia> {
    return requireNative().extractStillFrame(uri, kind, Math.max(0, Math.round(atMs)));
  },

  /** Editor pipette: colour of the photo at `nx`, `ny` (0..1 of the picture) as "#RRGGBB". */
  async sampleColor(uri: string, nx: number, ny: number): Promise<string> {
    return requireNative().sampleColor(uri, nx, ny);
  },

  /**
   * "Drehen" / "Spiegeln": copy of the photo, mirrored left/right first (when `flipH`)
   * then turned `quarterTurns` × 90° clockwise and tilted `angleDeg` clockwise, leaving transparent corners. Always pass the original `uri`.
   */
  async previewCornerFill(uri: string, kind: string, atMs: number, crop: NormalizedCrop, fill: CornerFill): Promise<CornerFillPreview | null> {
    return requireNative().previewCornerFill(uri, kind, atMs, crop, fill);
  },

  async detectStraightenAngle(uri: string): Promise<number | null> {
    return requireNative().detectStraightenAngle(uri);
  },

  async orientImage(uri: string, quarterTurns: number, flipH: boolean, angleDeg = 0, corners = 'empty'): Promise<LoadedMedia> {
    return requireNative().orientImage(uri, quarterTurns, flipH, angleDeg, corners);
  },

  /** Stops a running createAndAddSticker, which then rejects with code EXPORT_CANCELLED. */
  async cancelStickerExport(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.cancelStickerExport();
  },

  /** Starts making the sticker in the background while the preview is open; "Speichern" then takes it. */
  async prepareSticker(input: StickerJobInput): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.prepareSticker(stickerJob(input));
  },

  /** The preview closed: drop the sticker prepared for it. */
  async discardPreparedSticker(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.discardPreparedSticker();
  },

  async createAndAddSticker(
    input: CreateStickerInput
  ): Promise<CreateStickerResult> {
    return requireNative().createAndAddSticker({
      ...stickerJob(input),
      emojis: input.emojis.length > 0 ? input.emojis : ['😂'],
      targetPackIdentifier: input.targetPackIdentifier,
      replaceFileName: input.replaceFileName,
      editorDraftId: input.editorDraftId,
      projectJson: input.projectJson,
      soundUri: input.soundUri,
    });
  },

  async deleteGalleryMedia(uri: string): Promise<boolean> {
    return requireNative().deleteGalleryMedia(uri);
  },
};
