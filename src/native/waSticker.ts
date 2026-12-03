import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type {
  AppearanceMode,
  CreateStickerInput,
  CreateStickerResult,
  GalleryFilter,
  GalleryPageResult,
  IncomingPackInfo,
  LoadedMedia,
  MemeTextItem,
  MemeTextLayout,
  MemeTextStyle,
  OverlaySettings,
  PreviewRenderResult,
  PackShareMode,
  ShareFormat,
  ShareTarget,
  SmartCropResult,
  StickerPackInfo,
  StickerStyleConfig,
  SubjectCutoutResult,
  BrushStroke,
} from '../types';

/** Text look as the flat keys read by `memeTextStyle` in WaStickerModule.kt. */
interface NativeTextStyleKeys {
  textFont: string;
  textColor: string;
  outlineColor: string;
  outlinePx: number;
  textBold: boolean;
  textItalic: boolean;
  textUnderline: boolean;
  textStrike: boolean;
  textCaps: boolean;
}

/** One entry of `memeTexts`, read by `memeTextItem` in WaStickerModule.kt. */
interface NativeMemeText extends NativeTextStyleKeys {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  stretchW?: number;
  stretchH?: number;
}

/** Style keys read by `withStyleOptions` in WaStickerModule.kt. */
interface NativeStyleOptions {
  borderColor: string;
  memeTexts: NativeMemeText[];
  cutout: boolean;
  subjectOutline: boolean;
}

function textStyleKeys(t: MemeTextStyle): NativeTextStyleKeys {
  return {
    textFont: t.font,
    textColor: t.color,
    outlineColor: t.outlineColor,
    outlinePx: t.outlinePx,
    textBold: t.bold,
    textItalic: t.italic,
    textUnderline: t.underline,
    textStrike: t.strike,
    textCaps: t.caps,
  };
}

function nativeMemeText(item: MemeTextItem): NativeMemeText {
  const stretch = item.stretch ? { stretchW: item.stretch.w, stretchH: item.stretch.h } : {};
  return { text: item.text, ...item.box, ...stretch, ...textStyleKeys(item.style) };
}

function styleOptions(cfg: StickerStyleConfig): NativeStyleOptions {
  return {
    borderColor: cfg.borderColor,
    memeTexts: cfg.texts.filter((t) => t.text.trim().length > 0).map(nativeMemeText),
    cutout: cfg.cutoutUri !== null,
    subjectOutline: cfg.subjectOutline,
  };
}

interface NativeWaStickerModuleType {
  getInitialSharedMedia(): Promise<LoadedMedia | null>;
  clearSharedMedia(): Promise<boolean>;
  getLatestGalleryMedia(): Promise<LoadedMedia | null>;
  getGalleryMediaPage(
    filter: string,
    sortAsc: boolean,
    limit: number,
    offset: number
  ): Promise<GalleryPageResult>;
  detectSmartCrop(uri: string, kind: string): Promise<SmartCropResult>;
  segmentSubject(uri: string): Promise<SubjectCutoutResult>;
  createBlankCutout(uri: string): Promise<SubjectCutoutResult>;
  layoutMemeText(options: NativeMemeText & { aspect: number; pixelWidth: number }): Promise<MemeTextLayout>;
  refineCutout(options: {
    sourceUri: string;
    baseCutoutUri: string;
    strokes: BrushStroke[];
  }): Promise<{ cutoutUri: string }>;
  renderStickerPreview(options: {
    uri: string;
    kind: string;
    cropX: number;
    cropY: number;
    cropWidth: number;
    cropHeight: number;
    cornerRadiusRatio: number;
    borderStyle: string;
    borderWidthPx: number;
  } & NativeStyleOptions & {
    trimStartMs: number;
    trimEndMs: number;
    speedMultiplier: number;
    playback: string;
  }): Promise<PreviewRenderResult>;
  getTimelineThumbnails(
    uri: string,
    kind: string,
    count: number
  ): Promise<string[]>;
  getCapturedInbox(): Promise<LoadedMedia[]>;
  removeCapturedItem(uri: string): Promise<boolean>;
  clearCapturedInbox(): Promise<boolean>;
  getOverlaySettings(): Promise<OverlaySettings>;
  updateOverlaySettings(autoOpenEnabled: boolean): Promise<boolean>;
  getAppearanceMode(): Promise<string>;
  setAppearanceMode(mode: AppearanceMode): Promise<boolean>;
  isOnboardingDone(): Promise<boolean>;
  setOnboardingDone(done: boolean): Promise<boolean>;
  isHapticsEnabled(): Promise<boolean>;
  setHapticsEnabled(enabled: boolean): Promise<boolean>;
  haptic(kind: string): void;
  pickMedia(): Promise<LoadedMedia | null>;
  inspectMedia(uri: string): Promise<LoadedMedia>;
  createAndAddSticker(options: {
    uri: string;
    kind: string;
    cropX: number;
    cropY: number;
    cropWidth: number;
    cropHeight: number;
    cornerRadiusRatio: number;
    borderStyle: string;
    borderWidthPx: number;
  } & NativeStyleOptions & {
    trimStartMs: number;
    trimEndMs: number;
    speedMultiplier: number;
    playback: string;
    emojis: string[];
    targetPackIdentifier?: string;
    replaceFileName?: string;
  }): Promise<CreateStickerResult>;
  getPacks(): Promise<StickerPackInfo[]>;
  createPack(name: string, animated: boolean): Promise<StickerPackInfo[]>;
  renamePack(packIdentifier: string, newName: string): Promise<StickerPackInfo[]>;
  setPackTrayIcon(
    packIdentifier: string,
    fileName: string
  ): Promise<StickerPackInfo[]>;
  setStickerEmojis(packIdentifier: string, fileName: string, emojis: string[]): Promise<StickerPackInfo[]>;
  deletePack(packIdentifier: string): Promise<StickerPackInfo[]>;
  activatePackInWhatsApp(packIdentifier: string): Promise<boolean>;
  deleteSticker(packIdentifier: string, fileName: string): Promise<StickerPackInfo[]>;
  isWatcherRunning(): Promise<boolean>;
  setWatcherRunning(enabled: boolean): Promise<boolean>;
  deleteGalleryMedia(uri: string): Promise<boolean>;
  requestAddQuickTile(): Promise<'added' | 'already_added' | 'dismissed' | 'manual'>;
  openWhatsApp(): Promise<boolean>;
  isWhatsAppInstalled(): Promise<boolean>;
  shareStickers(
    packIdentifier: string,
    fileNames: string[],
    format: ShareFormat,
    target: ShareTarget
  ): Promise<boolean>;
  saveStickersToGallery(packIdentifier: string, fileNames: string[], format: ShareFormat): Promise<number>;
  copyStickerToPack(
    packIdentifier: string,
    fileName: string,
    targetPackIdentifier: string
  ): Promise<StickerPackInfo[]>;
  getShareTargets(): Promise<ShareTarget[]>;
  consumePendingTab(): Promise<string | null>;
  getIncomingPack(): Promise<IncomingPackInfo | { error: string } | null>;
  acceptIncomingPack(): Promise<string>;
  discardIncomingPack(): Promise<boolean>;
  sharePack(
    packIdentifier: string,
    mode: PackShareMode,
    withExtras: boolean,
    target: ShareTarget
  ): Promise<boolean>;
  requestMediaPermissions(): Promise<boolean>;
}

const NativeWaSticker: NativeWaStickerModuleType | undefined =
  NativeModules.WaStickerModule;

function requireNative(): NativeWaStickerModuleType {
  if (!NativeWaSticker) {
    throw new Error(
      Platform.OS === 'android'
        ? 'WaStickerModule ist im aktuellen Build nicht geladen.'
        : 'Dieses native Modul ist aktuell für Android konfiguriert.'
    );
  }
  return NativeWaSticker;
}

export const waStickerEmitter = NativeWaSticker
  ? new NativeEventEmitter(NativeModules.WaStickerModule)
  : null;

export const WaStickerBridge = {
  isAvailable: Boolean(NativeWaSticker),

  async getInitialSharedMedia(): Promise<LoadedMedia | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getInitialSharedMedia();
  },

  async clearSharedMedia(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.clearSharedMedia();
  },

  async requestMediaPermissions(): Promise<boolean> {
    if (!NativeWaSticker) return false;
    return NativeWaSticker.requestMediaPermissions();
  },

  async getLatestGalleryMedia(): Promise<LoadedMedia | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getLatestGalleryMedia();
  },

  async getGalleryMediaPage(
    filter: GalleryFilter,
    sortAsc: boolean,
    limit: number,
    offset: number
  ): Promise<GalleryPageResult> {
    if (!NativeWaSticker) return { items: [], hasMore: false };
    return NativeWaSticker.getGalleryMediaPage(filter, sortAsc, limit, offset);
  },

  async detectSmartCrop(uri: string, kind: string): Promise<SmartCropResult> {
    if (!NativeWaSticker) {
      return { x: 0, y: 0, width: 1, height: 1, detectedTikTokSheet: false };
    }
    return NativeWaSticker.detectSmartCrop(uri, kind);
  },

  /** "Freistellen" (ML Kit, on device). Rejects with a German message when unavailable. */
  /**
   * One meme text drawn like the export, with its size and line breaks. `aspect` is the
   * width/height of the cropped image, `pixelWidth` its width on screen in px.
   */
  async layoutMemeText(item: MemeTextItem, aspect: number, pixelWidth: number): Promise<MemeTextLayout> {
    return requireNative().layoutMemeText({ ...nativeMemeText(item), aspect, pixelWidth });
  },

  async segmentSubject(uri: string): Promise<SubjectCutoutResult> {
    return requireNative().segmentSubject(uri);
  },

  /** Transparent cut-out of the image's size, to paint the subject in by hand. */
  async createBlankCutout(uri: string): Promise<SubjectCutoutResult> {
    return requireNative().createBlankCutout(uri);
  },

  /** Replays brush strokes on the ML cut-out and returns a new PNG. */
  async refineCutout(
    sourceUri: string,
    baseCutoutUri: string,
    strokes: BrushStroke[]
  ): Promise<string> {
    const res = await requireNative().refineCutout({ sourceUri, baseCutoutUri, strokes });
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
      playback: cfg.playback,
    });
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

  async clearCapturedInbox(): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.clearCapturedInbox();
  },

  async getOverlaySettings(): Promise<OverlaySettings> {
    if (!NativeWaSticker) {
      return { autoOpenEnabled: false };
    }
    return NativeWaSticker.getOverlaySettings();
  },

  async updateOverlaySettings(settings: OverlaySettings): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.updateOverlaySettings(settings.autoOpenEnabled);
  },

  /** Saved "Erscheinungsbild"; "system" outside Android or when nothing is saved. */
  async getAppearanceMode(): Promise<AppearanceMode> {
    if (!NativeWaSticker) return 'system';
    const mode = await NativeWaSticker.getAppearanceMode();
    return mode === 'light' || mode === 'dark' ? mode : 'system';
  },

  async setAppearanceMode(mode: AppearanceMode): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.setAppearanceMode(mode);
  },

  /** "Vibration" setting; true outside Android or when nothing is saved. */
  async isHapticsEnabled(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.isHapticsEnabled();
  },

  async setHapticsEnabled(enabled: boolean): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.setHapticsEnabled(enabled);
  },

  /** Plays one haptic on the vibration motor; no-op outside Android. Use `haptic()` from src/motion. */
  haptic(kind: string): void {
    NativeWaSticker?.haptic(kind);
  },

  /** True once the intro was finished or skipped; also true outside Android. */
  async isOnboardingDone(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.isOnboardingDone();
  },

  async setOnboardingDone(done = true): Promise<void> {
    if (!NativeWaSticker) return;
    await NativeWaSticker.setOnboardingDone(done);
  },

  async pickMedia(): Promise<LoadedMedia | null> {
    return requireNative().pickMedia();
  },

  async inspectMedia(uri: string): Promise<LoadedMedia> {
    return requireNative().inspectMedia(uri);
  },

  async createAndAddSticker(
    input: CreateStickerInput
  ): Promise<CreateStickerResult> {
    return requireNative().createAndAddSticker({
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
      playback: input.playback,
      emojis: input.emojis.length > 0 ? input.emojis : ['😂'],
      targetPackIdentifier: input.targetPackIdentifier,
      replaceFileName: input.replaceFileName,
    });
  },

  async getPacks(): Promise<StickerPackInfo[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getPacks();
  },

  async createPack(name: string, animated: boolean): Promise<StickerPackInfo[]> {
    return requireNative().createPack(name, animated);
  },

  async renamePack(
    packIdentifier: string,
    newName: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().renamePack(packIdentifier, newName);
  },

  async setPackTrayIcon(
    packIdentifier: string,
    fileName: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().setPackTrayIcon(packIdentifier, fileName);
  },

  /** Replaces a sticker's emoji tags (1–3); returns all packs. */
  async setStickerEmojis(packIdentifier: string, fileName: string, emojis: string[]): Promise<StickerPackInfo[]> {
    return requireNative().setStickerEmojis(packIdentifier, fileName, emojis);
  },

  async deletePack(packIdentifier: string): Promise<StickerPackInfo[]> {
    return requireNative().deletePack(packIdentifier);
  },

  async activatePackInWhatsApp(packIdentifier: string): Promise<boolean> {
    return requireNative().activatePackInWhatsApp(packIdentifier);
  },

  async deleteSticker(
    packIdentifier: string,
    fileName: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().deleteSticker(packIdentifier, fileName);
  },

  async isWatcherRunning(): Promise<boolean> {
    if (!NativeWaSticker) return false;
    return NativeWaSticker.isWatcherRunning();
  },

  async setWatcherRunning(enabled: boolean): Promise<boolean> {
    return requireNative().setWatcherRunning(enabled);
  },

  async deleteGalleryMedia(uri: string): Promise<boolean> {
    return requireNative().deleteGalleryMedia(uri);
  },

  async requestAddQuickTile(): Promise<
    'added' | 'already_added' | 'dismissed' | 'manual'
  > {
    return requireNative().requestAddQuickTile();
  },

  async openWhatsApp(): Promise<boolean> {
    return requireNative().openWhatsApp();
  },

  /** True outside Android so no "WhatsApp nicht gefunden" shows in development. */
  async isWhatsAppInstalled(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.isWhatsAppInstalled();
  },

  /** Exports the stickers in [format] and opens [target] (or the share sheet). */
  async shareStickers(
    packIdentifier: string,
    fileNames: string[],
    format: ShareFormat,
    target: ShareTarget
  ): Promise<boolean> {
    return requireNative().shareStickers(packIdentifier, fileNames, format, target);
  },

  /** Saves the stickers to Pictures/Instant-Sticker; returns how many were saved. */
  async saveStickersToGallery(
    packIdentifier: string,
    fileNames: string[],
    format: ShareFormat
  ): Promise<number> {
    return requireNative().saveStickersToGallery(packIdentifier, fileNames, format);
  },

  /** Copies a sticker into another pack; the original stays. Returns all packs. */
  async copyStickerToPack(
    packIdentifier: string,
    fileName: string,
    targetPackIdentifier: string
  ): Promise<StickerPackInfo[]> {
    return requireNative().copyStickerToPack(packIdentifier, fileName, targetPackIdentifier);
  },

  /** Exports the whole pack in [mode] and opens [target] (or the share sheet). */
  async sharePack(
    packIdentifier: string,
    mode: PackShareMode,
    withExtras: boolean,
    target: ShareTarget
  ): Promise<boolean> {
    return requireNative().sharePack(packIdentifier, mode, withExtras, target);
  },

  /** Received pack file (or the reason it was rejected); null if none. */
  async getIncomingPack(): Promise<IncomingPackInfo | { error: string } | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.getIncomingPack();
  },

  /** Imports the received pack as a new pack; returns its identifier. */
  async acceptIncomingPack(): Promise<string> {
    return requireNative().acceptIncomingPack();
  },

  async discardIncomingPack(): Promise<boolean> {
    if (!NativeWaSticker) return true;
    return NativeWaSticker.discardIncomingPack();
  },

  /** Tab a homescreen-widget tap asked for ("create" / "packs"); cleared on read. */
  async consumePendingTab(): Promise<string | null> {
    if (!NativeWaSticker) return null;
    return NativeWaSticker.consumePendingTab();
  },

  /** Installed direct targets (WhatsApp, Telegram); off Android none. */
  async getShareTargets(): Promise<ShareTarget[]> {
    if (!NativeWaSticker) return [];
    return NativeWaSticker.getShareTargets();
  },
};
