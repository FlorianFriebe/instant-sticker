/** Types shared by the UI and the native bridge: media, sticker style, packs, gallery and export options. */
export type MediaKind = 'static' | 'gif' | 'video';

/** How an animated sticker plays: forever, forward then backward, or once. */
export type Playback = 'loop' | 'bounce' | 'once' | 'bounceOnce';

/** Stable packId/fileName keys for stickers with the same WebP bytes. */
export type StickerDuplicateGroup = string[];

/** 'custom' uses `StickerStyleConfig.borderColor`. */
export type BorderStyle = 'none' | 'white' | 'black' | 'custom';

/** Meme text fonts bundled in android/app/src/main/assets/fonts. */
export type MemeFont = 'meme' | 'klar' | 'serif' | 'hand' | 'rund';

/** Look of the meme text; colours are "#RRGGBB". */
export interface MemeTextStyle {
  font: MemeFont;
  color: string;
  outlineColor: string;
  /** Visible outline thickness in px on the 512 sticker; 0 = no outline. */
  outlinePx: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  caps: boolean;
  /** "Text → Effekt"; missing = still. A moving text makes a photo an animated sticker. */
  anim?: TextAnim;
  /** "Text → Form": speech bubble or banner behind the text; missing = none. */
  shape?: TextShape;
  /** Fill of `shape` as "#RRGGBB". */
  shapeColor?: string;
}

/** "Text → Form": what is drawn behind a text. */
export type TextShape = 'none' | 'bubble' | 'banner';

/** "Text → Effekt": how a text moves in each loop of the sticker. */
export type TextAnim = 'none' | 'fade' | 'wiggle' | 'pulse' | 'words';

/**
 * Free box of one meme text: centre (x, y) and size (w, h) as fractions of the
 * sticker image. The text wraps at the box width and grows to fill the box.
 */
export interface MemeTextBox {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Rotation in degrees, clockwise, around the centre. */
  r?: number;
}

/** One text on the sticker; `text` may contain line breaks. */
export interface MemeTextItem {
  id: string;
  text: string;
  style: MemeTextStyle;
  box: MemeTextBox;
  /**
   * Size (fractions of the image) the text is wrapped and sized in; it is then
   * stretched to `box`, so dragging a handle distorts the text. Missing = `box`.
   */
  stretch?: { w: number; h: number };
  /**
   * Chain: missing or true = the text only grows or shrinks evenly; false =
   * the side handles and "Breite"/"Höhe" pull it out of shape. Editor only.
   */
  locked?: boolean;
  /**
   * "Text → Sticker" with a picture: uri of a photo or own sticker shown in `box`
   * (keeping its shape) instead of `text`.
   */
  image?: string;
  /**
   * "Schere": true = cut off at the picture's edge (with its rounding); missing or
   * false = whole, it may reach past the picture into the free sticker area.
   */
  clip?: boolean;
  /** Element menu "Ausblenden": kept in the list, but not drawn and not in the sticker. */
  hidden?: boolean;
  /** Element menu "Sperren": cannot be moved, turned or resized on the canvas. Editor only. */
  pinned?: boolean;
  /** Element menu "Deckkraft": 0.1 … 1; missing = 1. */
  opacity?: number;
  flipX?: boolean;
  flipY?: boolean;
  /**
   * A drawn line as a layer (#307): `points` are x,y pairs relative to the box as it was drawn
   * (`stretch`), `width` is a share of the crop's long side at that size. Drawn instead of `text`.
   */
  line?: { color: string; width: number; points: number[]; opacity?: number; smooth?: boolean; shape?: 'circle' | 'rect' };
}

/**
 * Native layout of a meme text: size relative to the image width, the wrapped
 * lines and, on Android, the text drawn exactly like the export (`image`, a PNG
 * data URI of the box plus `padRatio` × image width on every side).
 */
export interface MemeTextLayout {
  fontRatio: number;
  lines: string[];
  image?: string;
  padRatio?: number;
  /** Box size (fractions of the image) this layout was made for. */
  boxW?: number;
  boxH?: number;
}

/** 'free' or a width:height ratio such as '1:1', '4:5' or an own format like '3:2'. */
export type AspectLock = 'free' | `${number}:${number}`;

export type GalleryFilter = 'all' | 'screenshots' | 'animated' | 'favorites';

/** "Zeitraum" of the gallery: added from `fromSec` up to (not including) `toSec`, Unix seconds; 0 = open. */
export interface GalleryDateRange {
  fromSec: number;
  toSec: number;
}

export interface LoadedMedia {
  uri: string;
  kind: MediaKind;
  width: number;
  height: number;
  durationMs: number;
  mimeType: string;
  displayName?: string;
  fromShareIntent?: boolean;
  /** Magnet recordings can start with Original sound switched off. */
  defaultStickerSound?: boolean;
  /** "Nur Text": an empty canvas; the editor starts with a text at 1:1. */
  textOnly?: boolean;
}

export interface GalleryMediaItem {
  id: string;
  uri: string;
  kind: MediaKind;
  width: number;
  height: number;
  durationMs: number;
  dateAddedSec: number;
  isFavorite: boolean;
  mimeType: string;
  displayName: string;
}

export interface GalleryPageResult {
  items: GalleryMediaItem[];
  hasMore: boolean;
}

/** "Erscheinungsbild" setting: follow the system or force light/dark. */
export type AppearanceMode = 'system' | 'light' | 'dark';

/** How much of the gallery Android lets the app see; "partial" = only photos picked in its dialog. */
export type MediaAccess = 'full' | 'partial' | 'none';

export interface OverlaySettings {
  autoOpenEnabled: boolean;
}

/** Installed app version (name like 1.0.3, code grows with every release, see release-apk.yml). */
export interface AppVersion {
  name: string;
  code: number;
  /** Installed by the Play Store: updates come from there, no own hint. */
  fromStore: boolean;
}

/** "Speicherplatz" in the settings, in bytes. */
export interface StorageUsage {
  packsBytes: number;
  cacheBytes: number;
}

/** Normalized crop rectangle in [0..1] relative to original media width/height */
export interface NormalizedCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SmartCropResult extends NormalizedCrop {
  detectedTikTokSheet: boolean;
  /** Largest inward correction on one edge in source pixels. */
  removedBorderPx?: number;
  /** Other moving areas of a recording, the likelier GIF first (#462). */
  others?: NormalizedCrop[];
}

export interface CropEdgeLines {
  x: number[];
  y: number[];
}

/** How the free crop was placed; 'subject' = "Motiv" (#300). */
export type UnlockedCropMode = 'auto' | 'full' | 'free' | 'subject';

/** One loop of a GIF in a screen recording ("Start und Ende erkennen"). */
export interface LoopRange {
  startMs: number;
  endMs: number;
}

export interface PreviewRenderResult {
  frames: string[];
  frameDurationMs: number;
  frameDurationsMs?: number[];
}

/** "Look → Filter" presets. */
export type LookFilter = 'none' | 'bw' | 'sepia' | 'warm' | 'fade' | 'vivid';

/** "Look": filter plus brightness / contrast / saturation in % (-50..50, 0 = unchanged). */
export interface LookSettings {
  filter: LookFilter;
  /** How strongly the filter applies, 0–100 % (missing = 100). */
  strength?: number;
  brightness: number;
  contrast: number;
  saturation: number;
  /** Cool to warm, -50..50. Missing values in older projects are neutral. */
  warmth?: number;
  /** Edge darkening, 0..100. */
  vignette?: number;
}

/** "Text → Stift": one line, points and width normalized to the image (width to its long side). */
export interface PaintStroke {
  smooth?: boolean;
  shape?: 'circle' | 'rect';
  color: string;
  width: number;
  points: number[];
  /** "Marker" (#278): 0..1, the whole line drawn see-through. Missing = 1. */
  opacity?: number;
}

export interface FrameCutoutOptions {
  accuracy: 'fast' | 'precise';
  area: 'crop' | 'full';
}

/** "Ecken füllen" (#316): Verlauf (`blur`), Weiterziehen (`extend`) or one colour. */
export type CornerFillMode = 'off' | 'blur' | 'extend' | 'color';

export interface CornerFillPreview {
  uri: string;
  sourceUri: string | null;
  colors: string[];
  /** Corners (bit mask, clockwise from top left) with an empty wedge of a rounded picture. */
  foundCorners: number;
  /** Even empty strips along the sides of the crop. */
  foundSides: boolean;
  /** Mean picture colour next to the gaps ("Rand"), "#RRGGBB". */
  edgeColor: string;
}

export interface CornerFill {
  mode: CornerFillMode;
  /** Softness of the fill and transition (0..100). */
  softnessPx: number;
  /** How deep into the middle of the sticker the blend reaches (0..100 %). */
  depthPct: number;
  color: string;
  /** "Farbe" uses the mean colour next to the gaps ("Rand") instead of `color`. */
  edgeColor: boolean;
  /** Bit mask in clockwise order, starting at top left. */
  corners: number;
  /** Also fill empty strips along the sides. */
  sides: boolean;
}

export type BorderKind = 'smooth' | 'dash' | 'dot' | 'scribble';

/** Individual rounding ratios in clockwise order, starting at top left. */
export type CornerRadii = readonly [number, number, number, number];

export interface StickerStyleConfig {
  cornerRadii?: CornerRadii;
  borderKind?: BorderKind;
  borderGapPx?: number;
  cornerFill?: CornerFill;
  crop: NormalizedCrop;
  cornerRadiusRatio: number;
  borderStyle: BorderStyle;
  borderWidthPx: number;
  /** "#RRGGBB", used when `borderStyle` is 'custom'. */
  borderColor: string;
  /** Meme texts in drawing order. */
  texts: MemeTextItem[];
  /** "Freistellen": PNG of the subject on transparent background, used instead of the media. */
  cutoutUri: string | null;
  /** Video or GIF: every frame is cut out on its own when saving (ML Kit). */
  cutoutFrames: boolean;
  frameCutoutOptions?: FrameCutoutOptions;
  /** With a cut-out: sticker outline around the subject in the border colour. */
  subjectOutline: boolean;
  /** With a cut-out: "#AARRGGBB" filled behind the subject in the sticker, or null. */
  cutoutBackground: string | null;
  /** With a cut-out: the outline stops at the picture's edge ("Rand → Schnitt", default on). */
  cutoutClip: boolean;
  look: LookSettings;
  strokes: PaintStroke[];
  trimStartMs: number;
  trimEndMs: number;
  /** Tempo of the whole clip while there are no `tempoPoints`. */
  speedMultiplier: number;
  /** "Kurven": the tempo along the clip. Missing or empty = `speedMultiplier` all the way. */
  tempoPoints?: CurvePoint[];
  /** Animated stickers: repeat, forward-then-backward, or play once. */
  playback: Playback;
  /** "Rückwärts": the frames run backwards (before `playback` is applied). Missing = forwards. */
  reverse?: boolean;
  /** "Trimmen → Frames": start times (ms) of frames taken out. Missing = none. */
  frameDrops?: number[];
  /** "Trimmen → Frames": start times (ms) of frames shown twice as long. Missing = none. */
  frameHolds?: number[];
  frameFactors?: FrameDurationEdit[];
}

/** A point on a curve of the timeline: from [ms] of the media on [value], easing to the next one or jumping there. */
export interface CurvePoint {
  ms: number;
  value: number;
  /** "Hart": the value stays until the next point. Missing = "Kurve". */
  hard?: true;
}

export type FrameDurationFactor = 0.5 | 1 | 2 | 4;

/** Duration multiplier for a frame starting at a source timestamp. */
export interface FrameDurationEdit {
  atMs: number;
  factor: FrameDurationFactor;
}

/** One frame of "Trimmen → Frames": start time in the source and a small picture. */
export interface StripFrame {
  atMs: number;
  uri: string;
}

export interface CreateStickerInput extends StickerStyleConfig {
  uri: string;
  kind: MediaKind;
  emojis: string[];
  targetPackIdentifier?: string;
  /** "Pack voll": replace this sticker of the target pack instead of adding. */
  replaceFileName?: string;
  /** Editor session retired only after the pack commit succeeds. */
  editorDraftId?: string;
  projectJson?: string;
  /** "Ton": a sound from buildStickerSound that goes with the sticker. */
  soundUri?: string;
}

/** How a sticker sound is made (keys of SoundCalls.recipeOf in Kotlin). */
export interface StickerSoundOptions {
  /** Video, recording or audio file the sound is taken from. */
  uri: string;
  /** Part of the source, in ms of the source. */
  startMs: number;
  endMs: number;
  /** Volume in percent, 0..200 (100 = unchanged). */
  volume?: number;
  /** Same tempo as the sticker. */
  speed?: number;
  /** "Rückwärts" and "Hin und her", like the frames. */
  reverse?: boolean;
  bounce?: boolean;
  /** Silence before the sound (ms of source time). */
  padStartMs?: number;
  /** The sound's own tempo with constant pitch ("Einpassen"); 1 or missing = unchanged. */
  stretch?: number;
  /** Length of the picture's range (ms of source time); a shorter sound ends in silence. */
  lengthMs?: number;
  fadeInMs?: number;
  fadeOutMs?: number;
  /** "Angleichen": even loudness (default on). */
  normalize?: boolean;
  /** "Rauschen weg". */
  denoise?: boolean;
  /** "Stimme": semitones, -12..12. */
  pitch?: number;
  /** "Stimme klar". */
  clear?: boolean;
  effect?: VoiceEffect;
  /** "Kurven": tempo and volume (%) along the range, in ms from its start. */
  tempoPoints?: CurvePoint[];
  volumePoints?: CurvePoint[];
}

/** Voice effects besides pitch; the names SoundEffects.kt knows. */
export type VoiceEffect = 'echo' | 'phone' | 'robot';

/** A built sticker sound in the app cache (Ogg Opus, or m4a before Android 10). */
export interface BuiltStickerSound {
  uri: string;
  extension: 'opus' | 'm4a';
  durationMs: number;
  sizeBytes: number;
}

/** What a source holds: sound or not, its length and waveform peaks (0..1) for the sound track. */
export interface SoundInfo {
  hasSound: boolean;
  durationMs: number;
  peaks: number[];
}

/** Source geometry and editable settings preserved across process restarts. */
export interface EditorDraftSettings {
  mode: 'crop' | 'text' | 'look' | 'cutout' | 'trim' | 'sound';
  stillFrameMs?: number;
  picture: {
    base: LoadedMedia;
    source: LoadedMedia;
    orientation: { turns: number; flipH: boolean; angle?: number; transparentCorners?: true; corners?: string };
  };
  aspectLock: AspectLock;
  unlockedCropMode?: UnlockedCropMode;
  customAspect: { w: number; h: number };
  style: StickerStyleConfig;
  frameCutout: boolean;
  frameBackground: string | null;
  frameOutlinePx: number;
  frameOutlineColor: string;
  cutout: {
    method: 'auto' | 'adjust' | 'manual' | null;
    mlResult: SubjectCutoutResult | null;
    refinedUri: string | null;
    strokes: BrushStroke[];
    appliedCount: number;
    smooth: number;
    outlinePx: number;
    outlineColor: string;
    backdropOpacity: number;
    backdropTint: string | null;
    backdropInSticker: boolean;
    clipAtEdge: boolean;
    /** Kept subjects (index into `mlResult.subjects`); missing in drafts from before single subjects. */
    chosen?: number[];
  };
}

/** Persistent sound source and unprocessed settings for re-editing; URI only for file/recording. */
export interface EditorSoundDraft {
  source: 'off' | 'original' | 'file' | 'recording';
  /** The source already contains rendered speed/direction effects (legacy project fallback). */
  baked?: boolean;
  uri: string | null;
  placement: { shiftMs: number; linked: boolean; fromMs: number; toMs: number; tempo?: number };
  /** Speaker off in the timeline: the settings stay, the sticker is saved without a sound. */
  silenced?: boolean;
  volume: number;
  /** "Kurven": volume in percent along the clip (ms of the video). */
  volumePoints?: CurvePoint[];
  extras: { fadeInMs: number; fadeOutMs: number; normalize: boolean; denoise: boolean; pitch: number; clear?: boolean; effect?: VoiceEffect };
}

/** A single temporary session. Preview sheets and undo history are transient. */
export interface EditorDraft {
  version: 1;
  id: string;
  original: LoadedMedia;
  galleryUri: string;
  packId: string | null;
  /** Recovery only: the pack sticker this work replaces when saved. */
  replaceFileName?: string;
  settings: EditorDraftSettings;
  sound?: EditorSoundDraft;
}

export interface StickerItemInfo {
  /** Native validation passed for the stored sound. */
  hasSound?: boolean;
  fileName: string;
  fileUri: string;
  /** Static first-frame WebP of an animated sticker (for calm overview previews and paused mode). */
  stillUri?: string;
  emojis: string[];
  isPlaceholder: boolean;
  sizeBytes: number;
  createdAt: number;
}

/** "Sticker teilen": sticker (WebP), GIF (animated everywhere) or image (PNG, first frame). */
export type ShareFormat = 'sticker' | 'gif' | 'image' | 'soundVideo';

/** Direct share targets; 'more' opens the Android share sheet. */
export type ShareTarget = 'whatsapp' | 'telegram' | 'more';

/** "Pack teilen": pack file for Instant-Sticker, all stickers into one chat, or GIFs as ZIP. */
/** 'telegram': imports the pack into Telegram as a new sticker set (Telegram's import API). */
export type PackShareMode = 'packFile' | 'stickers' | 'gifZip' | 'telegram';

/** Ask the Packs tab to open a pack and, with `fileName`, show one sticker large (widget, "Zum Pack"); `at` makes each tap new. */
export interface StickerOpenRequest {
  packId: string;
  /** null: just the pack. */
  fileName: string | null;
  at: number;
}

/** Where the share sheet sends to: a share target, or "In Galerie sichern". */
export type ShareDestination = ShareTarget | 'gallery';

/** What the share sheet shares: one sticker, a selection, or the whole pack. */
export type ShareSubject =
  | { kind: 'sticker'; fileName: string }
  | { kind: 'selection'; fileNames: string[] }
  | { kind: 'pack' };

/** "Pack empfangen": a received pack file waiting for the user's decision. */
export interface IncomingPackInfo {
  name: string;
  animated: boolean;
  stickerCount: number;
  totalBytes: number;
  previewUris: string[];
}

/** One widget of the app on the home screen, with the colour it shows right now. */
export interface PlacedWidget {
  id: number;
  name: string;
  color: string;
  /** e.g. "Nachtblau", "Wie die App", "Eigene Farbe". */
  colorName: string;
}

/** An app with a launcher icon ("Nur bestimmte Apps → Andere App suchen"). */
export interface InstalledApp {
  /** Name as on the home screen; screenshot file names carry the same name. */
  label: string;
  packageName: string;
  /** Small icon PNG in the cache, or null. */
  iconUri: string | null;
}

export interface StickerPackInfo {
  identifier: string;
  name: string;
  animated: boolean;
  imageDataVersion: string;
  addedToWhatsApp: boolean;
  realStickerCount: number;
  totalStickerCount: number;
  /** The pack's tray icon (its symbol in WhatsApp's sticker bar); missing when there is none yet. */
  trayUri?: string;
  stickers: StickerItemInfo[];
}

/** "Mülleimer": a deleted pack or sticker, kept 30 days. */
export interface TrashItem {
  id: string;
  kind: 'pack' | 'sticker';
  /** The pack it came from (for a pack: its own identifier). */
  packId: string;
  packName: string;
  animated: boolean;
  deletedAt: number;
  /** Whole days until it is deleted for good. */
  daysLeft: number;
  /** Pack only: number of stickers. */
  stickerCount: number;
  /** Tray icon of a pack or the sticker picture; null when missing. */
  previewUri: string | null;
}

/** "onExportProgress" event while an animated sticker is encoded. */
export interface ExportProgressEvent {
  /** 0–1 over the whole export. */
  fraction: number;
  phase: 'read' | 'cutout' | 'crop' | 'encode' | 'shrink';
  /** Frames done and total in this phase (both 0 before reading starts). */
  done: number;
  total: number;
}

export interface CreateStickerResult {
  packIdentifier: string;
  packName: string;
  animated: boolean;
  stickerFileName: string;
  stickerUri: string;
  sizeBytes: number;
  frameCount: number;
  needsWhatsAppActivation: boolean;
  whatsAppPromptLaunched: boolean;
}

/** One subject of a photo ("Motiv 1"): its PNG covers only the box (0..1), `contour` = outer line as x,y pairs. */
export interface CutoutSubject {
  cutoutUri: string;
  x: number;
  y: number;
  width: number;
  height: number;
  contour: number[];
}

/** How "Freistellen" builds the picture: the kept subjects, then every stroke in order. */
export interface CutoutRecipe {
  sourceUri: string;
  layers: CutoutSubject[];
  strokes: BrushStroke[];
  /** "Glätte" 0..100: the edge is smoothed (always at least a little). */
  smooth: number;
}

/** Result of `segmentSubject`; the subject box already includes a small margin. */
export interface SubjectCutoutResult {
  cutoutUri: string;
  width: number;
  height: number;
  subjectX?: number;
  subjectY?: number;
  subjectWidth?: number;
  subjectHeight?: number;
  /** Photos: every subject on its own, biggest first. `cutoutUri` holds all of them, finished. */
  subjects?: CutoutSubject[];
}

/**
 * Brush correction on a cut-out. `points` are x,y pairs normalized to the image;
 * `radius` is normalized to the image's longer side.
 */
export interface BrushStroke {
  erase: boolean;
  radius: number;
  points: number[];
  /**
   * `line` (default): a brush line of `radius`. `area`: the closed ring is filled.
   * `subject`: inside the ring only the subject the phone finds there.
   */
  mode?: 'line' | 'area' | 'subject';
}
