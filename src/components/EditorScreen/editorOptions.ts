/** Editor tabs, their labels and order, and all ScrubRuler ranges (*_RULER) and option lists. */
import { Colors } from '../../theme';
import { hasContent, TEXT_BOX_MIN, TEXT_BOX_MAX } from '../CropCanvas/memeTextMath';
import type {
  AspectLock,
  BorderStyle,
  LookFilter,
  MemeFont,
  MemeTextItem,
  MemeTextStyle,
  Playback,
  TextAnim,
  TextShape,
} from '../../types';

/** "Zuschnitt" holds the crop and the sticker style (corners, border). */
export type EditorMode = 'crop' | 'text' | 'look' | 'cutout' | 'trim' | 'sound';

const MODE_LABELS: Record<EditorMode, string> = {
  crop: 'Zuschnitt',
  text: 'Text',
  look: 'Look',
  cutout: 'Freistellen',
  trim: 'Trimmen',
  sound: 'Ton',
};

export const modeLabel = (mode: EditorMode): string => MODE_LABELS[mode];

/**
 * Editor tabs for a medium: animated ones also get "Trimmen" ("Freistellen" then works
 * frame by frame, the sound sits under the frames), still images "Ton" (#346), a text-only
 * sticker (empty canvas) neither.
 */
export function editorModes(isAnimated: boolean, textOnly: boolean): EditorMode[] {
  if (textOnly) return ['crop', 'text'];
  return isAnimated
    ? ['crop', 'text', 'look', 'cutout', 'trim']
    : ['crop', 'text', 'look', 'cutout', 'sound'];
}

/** "Look → Filter" tiles. */
export const LOOK_FILTERS: { value: LookFilter; label: string }[] = [
  { value: 'none', label: 'Original' },
  { value: 'bw', label: 'S/W' },
  { value: 'sepia', label: 'Sepia' },
  { value: 'warm', label: 'Warm' },
  { value: 'fade', label: 'Blass' },
  { value: 'vivid', label: 'Kräftig' },
];

/** "Look → Filter → Stärke": how strongly the filter applies, in %. */
export const LOOK_STRENGTH_RULER = {
  min: 0,
  max: 100,
  step: 5,
  reset: 100,
  stops: [
    { value: 0, label: 'Aus' },
    { value: 50, label: '50 %' },
    { value: 100, label: 'Voll' },
  ],
};

/** "Look → Filter → Vignette": edge darkening in %. */
export const VIGNETTE_RULER = { ...LOOK_STRENGTH_RULER, reset: 0 };

/** "Look → Licht": Helligkeit, Kontrast, Sättigung and Wärme (0 = unchanged). */
export const LOOK_RULER = {
  min: -50,
  max: 50,
  step: 1,
  reset: 0,
  stops: [
    { value: -50, label: '−50' },
    { value: 0, label: '0' },
    { value: 50, label: '+50' },
  ],
};

/** "Text → Stift": line width in dp on screen. */
export const PEN_RULER = {
  min: 2,
  max: 40,
  step: 1,
  reset: 8,
  stops: [
    { value: 2, label: 'Fein' },
    { value: 8, label: 'Mittel' },
    { value: 40, label: 'Dick' },
  ],
};

/**
 * "Zuschnitt → Verhältnis" (#299): the three ratio buttons (#340: 9:16 dropped), each written upright (W:H, W ≤ H).
 * A long press gives a button its own ratio, kept on the phone (`useRatioPills`).
 */
export const RATIO_PILLS: AspectLock[] = ['1:1', '4:5', '3:4'];

/** "Zuschnitt → Rand": source pixels per edge; the range follows the room around the frame. */
export const CROP_INSET_RULER = {
  step: 1,
  reset: 0,
  stops: [{ value: 0, label: '0' }],
};

/** Start value of an own ratio in older drafts ("Eigenes" before #299). */
export const DEFAULT_CUSTOM_ASPECT = { w: 3, h: 2 };
/** Each side of the own format is 1..CUSTOM_ASPECT_MAX. */
export const CUSTOM_ASPECT_MAX = 21;

/** "Rundung" ruler in percent of the shorter crop side (cornerRadiusRatio × 100). */
export const CORNER_RULER = {
  min: 0,
  max: 30,
  step: 0.5,
  reset: 10.5,
  stops: [
    { value: 0, label: 'Eckig' },
    { value: 10.5, label: 'TikTok' },
    { value: 30, label: 'Kreis' },
  ],
};

/** "Ecken füllen → Weichheit" (#316): free 0..100 % softness and blur strength. */
export const CORNER_SOFTNESS_RULER = { min: 0, max: 100, step: 1, reset: 35, stops: [] };

/** "Ecken füllen → Tiefe": how deep into the middle the blend reaches (0..100 %). */
export const CORNER_DEPTH_RULER = { min: 0, max: 100, step: 1, reset: 25, stops: [] };

/** Transparent gap between picture and outline, in sticker pixels. */
export const BORDER_GAP_RULER = { min: 0, max: 16, step: 1, reset: 0, stops: [] };

/** "Kontur" ruler of the sticker frame in px on the 512 sticker (0 = no frame). */
export const BORDER_RULER = {
  min: 0,
  max: 24,
  step: 1,
  /** Thickness a frame gets when a colour is picked while it is off. */
  onDefault: 10,
  stops: [
    { value: 0, label: 'Aus' },
    { value: 12, label: 'Mittel' },
    { value: 24, label: 'Dick' },
  ],
};


/** Text "Kontur" ruler: visible outline in px on the 512 sticker (0 = none). */
export const TEXT_OUTLINE_RULER = {
  min: 0,
  max: 12,
  step: 1,
  reset: 4,
  stops: [
    { value: 0, label: '0 px' },
    { value: 4, label: '4 px' },
    { value: 8, label: '8 px' },
    { value: 12, label: '12 px' },
  ],
};

/** "Freistellen → Kontur": outline around the subject in px on the 512 sticker (0 = none). */
export const CUTOUT_OUTLINE_RULER = {
  min: 0,
  max: 24,
  step: 1,
  reset: 8,
  stops: [
    { value: 0, label: 'Aus' },
    { value: 12, label: 'Mittel' },
    { value: 24, label: 'Dick' },
  ],
};

/** "Freistellen → Hintergrund": how visible the removed part is in the editor, in %. */
export const CUTOUT_BACKDROP_RULER = {
  min: 0,
  max: 100,
  step: 5,
  reset: 30,
  stops: [
    { value: 0, label: 'Weg' },
    { value: 30, label: 'Leicht' },
    { value: 100, label: 'Voll' },
  ],
};

/** "Freistellen → Rand → Glätte" in %: how smooth the cut edge is (0 still anti-aliased). */
export const CUTOUT_SMOOTH_RULER = {
  min: 0,
  max: 100,
  step: 5,
  reset: 30,
  stops: [
    { value: 0, label: 'Fein' },
    { value: 30, label: 'Weich' },
    { value: 100, label: 'Rund' },
  ],
};

/** "Freistellen → Pinsel": brush diameter in dp on screen. */
export const BRUSH_RULER = {
  min: 8,
  max: 60,
  step: 1,
  reset: 28,
  stops: [
    { value: 8, label: 'Fein' },
    { value: 34, label: 'Mittel' },
    { value: 60, label: 'Grob' },
  ],
};

export interface SwatchColor {
  label: string;
  hex: string;
}

/** Quick colour swatches (sticker colours, not UI theme colours). */
export const SWATCH_COLORS: SwatchColor[] = [
  { label: 'Weiß', hex: '#FFFFFF' },
  { label: 'Schwarz', hex: '#111111' },
  { label: 'Orange', hex: '#FF6117' },
  { label: 'Gelb', hex: '#FFD21F' },
];

/** All colour dots of the colour panels, in order; each panel shows as many as fit its row. */
export const PALETTE: SwatchColor[] = [
  ...SWATCH_COLORS,
  { label: 'Blau', hex: '#2F80ED' },
  { label: 'Grün', hex: '#16A34A' },
  { label: 'Rot', hex: '#E11D48' },
  { label: 'Lila', hex: '#8B5CF6' },
];

/** Name of a colour for the tool values ("Weiß"), or its hex. */
export function colorName(hex: string): string {
  return PALETTE.find((c) => c.hex === hex)?.label ?? hex;
}

export const FONT_OPTIONS: { label: string; value: MemeFont }[] = [
  { label: 'Meme', value: 'meme' },
  { label: 'Klar', value: 'klar' },
  { label: 'Serif', value: 'serif' },
  { label: 'Hand', value: 'hand' },
  { label: 'Rund', value: 'rund' },
];

/** Classic meme look: white caps with a thick black outline. */
export const DEFAULT_TEXT_STYLE: MemeTextStyle = {
  font: 'meme',
  color: '#FFFFFF',
  outlineColor: '#000000',
  outlinePx: 4,
  bold: true,
  italic: false,
  underline: false,
  strike: false,
  caps: true,
};

/** "Zuschnitt → Drehen → Winkel": small tilt of the photo in degrees (zoomed in to fill). */
export const ANGLE_RULER = {
  min: -45,
  max: 45,
  step: 1,
  reset: 0,
  stops: [
    { value: -45, label: '−45°' },
    { value: 0, label: '0°' },
    { value: 45, label: '45°' },
  ],
};

/** "Trimmen → Tempo" ruler; double tap resets to 1×. */
export const SPEED_RULER = {
  min: 0.5,
  max: 2,
  step: 0.05,
  reset: 1,
  stops: [
    { value: 0.5, label: '0,5×' },
    { value: 1, label: '1×' },
    { value: 2, label: '2×' },
  ],
};

/** "Trimmen → Lautst." (#344) in percent; double tap resets to 100 %. */
export const VOLUME_RULER = {
  min: 0,
  max: 200,
  step: 5,
  reset: 100,
  stops: [
    { value: 0, label: '0 %' },
    { value: 100, label: '100 %' },
    { value: 200, label: '200 %' },
  ],
};

/** "Ton-Einstellungen → Ein / Aus" (#347): fade in and out in ms. */
export const FADE_RULER = {
  min: 0,
  max: 2000,
  step: 100,
  reset: 0,
  stops: [
    { value: 0, label: 'Aus' },
    { value: 500, label: '0,5 s' },
    { value: 1000, label: '1 s' },
    { value: 2000, label: '2 s' },
  ],
};

/** "Ton-Einstellungen → Stimme" (#347): normal, higher, lower (semitones). */
export const VOICE_STEPS = [
  { pitch: 0, label: 'Normal' },
  { pitch: 4, label: 'Hoch' },
  { pitch: -4, label: 'Tief' },
] as const;

/** "Ton-Einstellungen → −0,1 / +0,1": the sound moves this many ms. */
export const SOUND_NUDGE_MS = 100;

/** Element menu "Deckkraft" in percent. */
export const OPACITY_RULER = {
  min: 10,
  max: 100,
  step: 5,
  reset: 100,
  stops: [
    { value: 25, label: '25 %' },
    { value: 50, label: '50 %' },
    { value: 100, label: '100 %' },
  ],
};

/** Element centre in percent of the crop, with one percent per step. */
export const ELEMENT_POSITION_RULER = { min: 0, max: 100, step: 1, resetValue: 50, stops: [] };

/** Element rotation in degrees, without snapping to the drag angles. */
export const ELEMENT_ANGLE_RULER = { min: -180, max: 180, step: 1, resetValue: 0, stops: [] };

/** Element width or height as a percentage of the crop dimension. */
export const ELEMENT_SIZE_RULER = { min: TEXT_BOX_MIN * 100, max: TEXT_BOX_MAX * 100, step: 1, stops: [] };

/** "Trimmen → Abspielen". */
export const PLAYBACK_OPTIONS: { value: Playback; label: string }[] = [
  { value: 'loop', label: 'Schleife' },
  { value: 'bounce', label: 'Hin und her' },
  { value: 'once', label: 'Einmal' },
];

/** "Text → Effekt" choices. */
export const TEXT_ANIMS: { value: TextAnim; label: string; short: string }[] = [
  { value: 'none', label: 'Aus', short: 'Aus' },
  { value: 'fade', label: 'Einblenden', short: 'Blende' },
  { value: 'wiggle', label: 'Wackeln', short: 'Wackeln' },
  { value: 'pulse', label: 'Pulsieren', short: 'Puls' },
  { value: 'words', label: 'Wort für Wort', short: 'Wörter' },
];

/**
 * "Text → Form": choosing a shape also sets a fitting text look (dark text on a white
 * bubble, white text on an orange banner); "Ohne" brings back the meme outline.
 */
export const TEXT_SHAPES: { value: TextShape; label: string; short: string; look: Partial<MemeTextStyle> }[] = [
  { value: 'none', label: 'Ohne', short: 'Ohne', look: { color: '#FFFFFF', outlineColor: '#000000', outlinePx: 4 } },
  {
    value: 'bubble',
    label: 'Sprechblase',
    short: 'Blase',
    look: { shapeColor: '#FFFFFF', color: '#000000', outlineColor: '#000000', outlinePx: 0 },
  },
  { value: 'banner', label: 'Banner', short: 'Banner', look: { shapeColor: '#FF6117', color: '#FFFFFF', outlinePx: 0 } },
];

/** True when a visible text moves; then even a photo is saved as an animated sticker. */
export function hasMovingText(texts: MemeTextItem[]): boolean {
  return texts.some((t) => hasContent(t) && (t.style.anim ?? 'none') !== 'none');
}

/** Most texts one sticker can carry. */
export const MAX_MEME_TEXTS = 10;

/** Frame style the native renderer expects, derived from thickness and colour. */
export function borderStyleFor(widthPx: number, hex: string): BorderStyle {
  if (widthPx <= 0) return 'none';
  if (hex === Colors.stickerBorderWhite) return 'white';
  if (hex === Colors.stickerBorderBlack) return 'black';
  return 'custom';
}
