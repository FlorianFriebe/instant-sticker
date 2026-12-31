/** The raw native module `WaStickerModule` and its method signatures (see WaStickerModule.kt). */
import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type {
  AppVersion,
  AppearanceMode,
  BuiltStickerSound,
  SoundInfo,
  StickerSoundOptions,
  FrameCutoutOptions,
  CreateStickerResult,
  CurvePoint,
  FrameDurationEdit,
  GalleryPageResult,
  IncomingPackInfo,
  LoadedMedia,
  MediaAccess,
  MemeTextLayout,
  OverlaySettings,
  StorageUsage,
  PackShareMode,
  PreviewRenderResult,
  ShareFormat,
  ShareTarget,
  InstalledApp,
  PlacedWidget,
  LoopRange,
  NormalizedCrop,
  SmartCropResult,
  CropEdgeLines,
  CornerFill,
  CornerFillPreview,
  StickerDuplicateGroup,
  StickerPackInfo,
  TrashItem,
  StripFrame,
  SubjectCutoutResult,
  CutoutRecipe,
} from '../../types';
import type { NativeMemeText, NativeStyleOptions } from './nativeStyle';

/** How a sticker looks and moves, in the flat keys WaStickerModule.kt reads (no pack, no emojis). */
export type NativeStickerJob = {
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
  tempoPoints: CurvePoint[];
  playback: string;
  reverse: boolean;
  frameDrops: number[];
  frameHolds: number[];
  frameFactors: FrameDurationEdit[];
};

export interface NativeWaStickerModuleType {
  getInitialSharedMedia(): Promise<LoadedMedia | null>;
  clearSharedMedia(): Promise<boolean>;
  takeSharedMediaError(): Promise<string | null>;
  getLatestGalleryMedia(): Promise<LoadedMedia | null>;
  getGalleryMediaPage(
    filter: string,
    sortAsc: boolean,
    limit: number,
    offset: number,
    fromSec: number,
    toSec: number,
    fileNameQuery: string
  ): Promise<GalleryPageResult>;
  getGalleryThumbnails(uris: string[]): Promise<string[]>;
  detectSmartCrop(uri: string, kind: string): Promise<SmartCropResult>;
  findCropEdges(uri: string, kind: string, atMs: number): Promise<CropEdgeLines>;
  getCropLoupeFrame(uri: string, kind: string, atMs: number): Promise<string | null>;
  detectCropAtPoint(uri: string, kind: string, x: number, y: number, atMs: number): Promise<SmartCropResult | null>;
  detectLoop(uri: string, crop: NormalizedCrop, fromMs: number): Promise<LoopRange | null>;
  segmentSubject(
    uri: string,
    options: { accuracy: FrameCutoutOptions['accuracy']; crop: NormalizedCrop | null } | { smooth: number }
  ): Promise<SubjectCutoutResult>;
  layoutMemeText(options: NativeMemeText & { aspect: number; pixelWidth: number }): Promise<MemeTextLayout>;
  refineCutout(options: CutoutRecipe & { maxSide: number }): Promise<{ cutoutUri: string }>;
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
    tempoPoints: CurvePoint[];
    playback: string;
    reverse: boolean;
    frameDrops: number[];
    frameHolds: number[];
    frameFactors: FrameDurationEdit[];
  }): Promise<PreviewRenderResult>;
  getFrameStrip(uri: string, kind: string, startMs: number, endMs: number): Promise<StripFrame[]>;
  getTimelineThumbnails(
    uri: string,
    kind: string,
    count: number
  ): Promise<string[]>;
  getCapturedInbox(): Promise<LoadedMedia[]>;
  removeCapturedItem(uri: string): Promise<boolean>;
  keepCapturedItem(uri: string, mimeType: string): Promise<string>;
  clearCapturedInbox(): Promise<boolean>;
  getOverlaySettings(): Promise<OverlaySettings>;
  updateOverlaySettings(autoOpenEnabled: boolean): Promise<boolean>;
  getAppearanceMode(): Promise<string>;
  saveEditorDraft(json: string): Promise<void>;
  loadEditorDraft(): Promise<string | null>;
  saveStickerProject(packId: string, fileName: string, json: string): Promise<boolean>;
  loadStickerProject(packId: string, fileName: string): Promise<string | null>;
  discardEditorDraft(id: string): Promise<void>;
  setAppearanceMode(mode: AppearanceMode): Promise<boolean>;
  getManufacturer(): Promise<string>;
  getAppVersion(): Promise<AppVersion>;
  getScreenshotApps(): Promise<string[]>;
  getLaunchableApps(): Promise<InstalledApp[]>;
  getStorageUsage(): Promise<StorageUsage>;
  clearCache(): Promise<number>;
  isOnboardingDone(): Promise<boolean>;
  setOnboardingDone(done: boolean): Promise<boolean>;
  missingEmojis(emojis: string[]): Promise<string[]>;
  getAppValue(key: string): Promise<string | null>;
  setAppValue(key: string, value: string | null): Promise<boolean>;
  getPlacedWidgets(): Promise<PlacedWidget[]>;
  openWidgetSettings(widgetId: number): Promise<boolean>;
  isHapticsEnabled(): Promise<boolean>;
  setHapticsEnabled(enabled: boolean): Promise<boolean>;
  haptic(kind: string): void;
  setBackGestureGuard(topDp: number, heightDp: number): void;
  pickMedia(): Promise<LoadedMedia | null>;
  createSlideshow(uris: string[]): Promise<LoadedMedia>;
  takePhoto(): Promise<LoadedMedia | null>;
  inspectMedia(uri: string): Promise<LoadedMedia>;
  createTextCanvas(): Promise<LoadedMedia>;
  getClipboardMedia(): Promise<LoadedMedia | null>;
  queueInInbox(uris: string[]): Promise<boolean>;
  extractStillFrame(uri: string, kind: string, atMs: number): Promise<LoadedMedia>;
  sampleColor(uri: string, nx: number, ny: number): Promise<string>;
  orientImage(uri: string, quarterTurns: number, flipH: boolean, angleDeg: number, corners: string): Promise<LoadedMedia>;
  detectStraightenAngle(uri: string): Promise<number | null>;
  previewCornerFill(uri: string, kind: string, atMs: number, crop: NormalizedCrop, fill: CornerFill): Promise<CornerFillPreview | null>;
  cancelStickerExport(): Promise<boolean>;
  prepareSticker(options: NativeStickerJob): Promise<boolean>;
  discardPreparedSticker(): Promise<boolean>;
  createAndAddSticker(options: NativeStickerJob & {
    emojis: string[];
    targetPackIdentifier?: string;
    replaceFileName?: string;
    editorDraftId?: string;
    projectJson?: string;
    soundUri?: string;
  }): Promise<CreateStickerResult>;
  getSoundInfo(uri: string, buckets: number): Promise<SoundInfo>;
  buildStickerSound(options: StickerSoundOptions): Promise<BuiltStickerSound | null>;
  stickerSound(packId: string, fileName: string): Promise<{ uri: string; durationMs: number } | null>;
  restoreRemovedStickerSound(packId: string, fileName: string, uri: string): Promise<boolean>;
  stageStickerSound(packId: string, fileName: string): Promise<string | null>;
  removeStickerSound(packId: string, fileName: string): Promise<string | null>;
  setStickerSound(packId: string, fileName: string, soundUri: string | null): Promise<boolean>;
  pickAudioFile(): Promise<string | null>;
  playSoundPreview(uri: string, loop: boolean, volume: number): Promise<boolean>;
  followSoundPreview(uri: string, positionMs: number): Promise<boolean>;
  stopSoundPreview(): Promise<boolean>;
  requestMicPermission(): Promise<boolean>;
  startSoundRecording(): Promise<boolean>;
  getRecordingLevel(): Promise<{ level: number; elapsedMs: number }>;
  stopSoundRecording(): Promise<string | null>;
  cancelSoundRecording(): Promise<boolean>;
  getPacks(): Promise<StickerPackInfo[]>;
  isStickerDragMultiWindow(): Promise<boolean>;
  startStickerDrag(viewTag: number, packId: string, fileName: string, multiWindowOnly: boolean): Promise<boolean>;
  findDuplicateStickers(): Promise<StickerDuplicateGroup[]>;
  createPack(name: string, animated: boolean): Promise<StickerPackInfo[]>;
  renamePack(packIdentifier: string, newName: string): Promise<StickerPackInfo[]>;
  setPackTrayIcon(
    packIdentifier: string,
    fileName: string
  ): Promise<StickerPackInfo[]>;
  setStickerEmojis(packIdentifier: string, fileName: string, emojis: string[]): Promise<StickerPackInfo[]>;
  deletePack(packIdentifier: string): Promise<StickerPackInfo[]>;
  activatePackInWhatsApp(packIdentifier: string): Promise<boolean>;
  setPackSoundsMuted(packIdentifier: string, muted: boolean): Promise<boolean>;
  deleteSticker(packIdentifier: string, fileName: string): Promise<StickerPackInfo[]>;
  getTrash(): Promise<TrashItem[]>;
  restoreFromTrash(id: string): Promise<StickerPackInfo[]>;
  deleteFromTrash(id: string): Promise<TrashItem[]>;
  emptyTrash(): Promise<TrashItem[]>;
  reorderStickers(packIdentifier: string, fileNames: string[]): Promise<StickerPackInfo[]>;
  isWatcherRunning(): Promise<boolean>;
  setWatcherRunning(enabled: boolean): Promise<boolean>;
  deleteGalleryMedia(uri: string): Promise<boolean>;
  requestAddQuickTile(): Promise<'added' | 'already_added' | 'dismissed' | 'manual'>;
  isQuickTileAdded(): Promise<boolean>;
  openWhatsApp(): Promise<boolean>;
  isWhatsAppInstalled(): Promise<boolean>;
  refreshWhatsAppSoundSupport(): Promise<void>;
  claimStickerSoundWarning(packId: string, activating: boolean): Promise<string | null>;
  shareStickers(
    packIdentifier: string,
    fileNames: string[],
    format: ShareFormat,
    target: ShareTarget,
    background: string
  ): Promise<boolean>;
  saveStickersToGallery(packIdentifier: string, fileNames: string[], format: ShareFormat, background: string): Promise<number>;
  copyStickerToPack(
    packIdentifier: string,
    fileName: string,
    targetPackIdentifier: string
  ): Promise<StickerPackInfo[]>;
  moveStickerToPack(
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
  getMediaAccess(): Promise<MediaAccess>;
  requestAllMedia(): Promise<MediaAccess>;
}
export const NativeWaSticker: NativeWaStickerModuleType | undefined =
  NativeModules.WaStickerModule;

export function requireNative(): NativeWaStickerModuleType {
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
