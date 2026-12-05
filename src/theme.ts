/**
 * Instant-Sticker design tokens.
 *
 * Brand: orange #FF6117, anthracite #252525, light grey #EAEAEA. No gradients;
 * a few translucent "glass" surfaces. `LightColors` / `DarkColors` are the two
 * semantic palettes of the redesign; read the active one via `useTheme()`.
 * `Colors` is the static dark palette for screens not yet migrated to `useTheme()`.
 */
export const Brand = {
  orange: '#FF6117',
  orangePressed: '#E0500D',
  anthracite: '#252525',
  grey: '#EAEAEA',
  white: '#FFFFFF',
} as const;

export interface ThemeColors {
  /** Screen background. */
  bg: string;
  /** Bottom sheets and cards. */
  sheet: string;
  card: string;
  /** Segmented control track and its selected segment. */
  segment: string;
  segmentOn: string;
  /** Soft shadow under the selected segment (`boxShadow`); empty where the theme needs none. */
  segmentShadow: string;
  /** A shade darker than `segment`: tiles that pick a way of working (Auto, Voll, Frei) beside plain choices. */
  segmentDeep: string;
  textPrimary: string;
  textSecondary: string;
  /** Hairlines and dividers. */
  line: string;
  /** Drag handle on top of bottom sheets. */
  handle: string;
  accent: string;
  accentPressed: string;
  /** Text and icons on top of `accent`. */
  accentOn: string;
  /** Orange header behind the main view (dark mode uses a neutral surface). */
  header: string;
  headerText: string;
  /** Glass buttons on the header and on media. */
  glass: string;
  glassBorder: string;
  /** Glass buttons on the orange header. */
  glassOnAccent: string;
  glassOnAccentBorder: string;
  success: string;
  successSurface: string;
  danger: string;
  /** Inverted surfaces (snackbar, tooltips). */
  inverse: string;
  inverseText: string;
  backdrop: string;
  /** Floating bottom navigation pill and its inactive labels. */
  nav: string;
  navText: string;
  /** Placeholder behind thumbnails while they load. */
  thumb: string;
  /** Small badges (duration, GIF) drawn on top of thumbnails. */
  mediaBadge: string;
  mediaBadgeText: string;
  /** Light pill button on the header ("Neu"); its label uses `accent`. */
  headerButton: string;
  /** Soft background behind destructive actions ("Pack löschen"). */
  dangerSurface: string;
  /** Light scrim behind unchecked check circles on top of stickers. */
  scrimSoft: string;
  /** Faint track on `inverse` surfaces (countdown ring of the undo bar). */
  inverseTrack: string;
  /** Soft orange tint behind small accent icon buttons (refresh on the pack card). */
  accentSurface: string;
  /** Near-black background of the full-screen sticker view. */
  viewer: string;
}

export const LightColors: ThemeColors = {
  bg: Brand.grey,
  sheet: Brand.white,
  card: Brand.white,
  segment: Brand.grey,
  segmentOn: Brand.white,
  segmentShadow: '0px 1px 3px rgba(0, 0, 0, 0.12)',
  segmentDeep: '#D9D9D9',
  textPrimary: Brand.anthracite,
  textSecondary: '#7A7A7A',
  line: Brand.grey,
  handle: '#D4D4D4',
  accent: Brand.orange,
  accentPressed: Brand.orangePressed,
  accentOn: Brand.white,
  header: Brand.orange,
  headerText: Brand.white,
  glass: 'rgba(255, 255, 255, 0.55)',
  glassBorder: 'rgba(255, 255, 255, 0.9)',
  glassOnAccent: 'rgba(255, 255, 255, 0.18)',
  glassOnAccentBorder: 'rgba(255, 255, 255, 0.45)',
  success: '#178A3E',
  successSurface: '#E3F6E8',
  danger: '#D93025',
  inverse: Brand.anthracite,
  inverseText: Brand.white,
  backdrop: 'rgba(0, 0, 0, 0.45)',
  nav: Brand.anthracite,
  navText: '#BDBDBD',
  thumb: '#D6D6D6',
  mediaBadge: 'rgba(0, 0, 0, 0.55)',
  mediaBadgeText: Brand.white,
  headerButton: Brand.white,
  dangerSurface: 'rgba(217, 48, 37, 0.1)',
  scrimSoft: 'rgba(0, 0, 0, 0.25)',
  inverseTrack: 'rgba(255, 255, 255, 0.2)',
  accentSurface: 'rgba(255, 97, 23, 0.12)',
  viewer: 'rgba(12, 12, 12, 0.94)',
};

export const DarkColors: ThemeColors = {
  bg: '#141414',
  sheet: '#222222',
  card: '#222222',
  segment: '#2E2E2E',
  segmentOn: '#454545',
  segmentShadow: '',
  segmentDeep: '#3B3B3B',
  textPrimary: '#F2F2F2',
  textSecondary: '#9A9A9A',
  line: '#333333',
  handle: '#4A4A4A',
  accent: Brand.orange,
  accentPressed: Brand.orangePressed,
  accentOn: Brand.white,
  header: '#222222',
  headerText: '#F2F2F2',
  glass: 'rgba(255, 255, 255, 0.07)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassOnAccent: 'rgba(255, 255, 255, 0.07)',
  glassOnAccentBorder: 'rgba(255, 255, 255, 0.14)',
  success: '#4ADE80',
  successSurface: 'rgba(74, 222, 128, 0.14)',
  danger: '#EF4444',
  inverse: '#F2F2F2',
  inverseText: '#141414',
  backdrop: 'rgba(0, 0, 0, 0.6)',
  nav: '#2E2E2E',
  navText: '#BDBDBD',
  thumb: '#2E2E2E',
  mediaBadge: 'rgba(0, 0, 0, 0.55)',
  mediaBadgeText: Brand.white,
  headerButton: '#F2F2F2',
  dangerSurface: 'rgba(239, 68, 68, 0.16)',
  scrimSoft: 'rgba(0, 0, 0, 0.25)',
  inverseTrack: 'rgba(0, 0, 0, 0.12)',
  accentSurface: 'rgba(255, 97, 23, 0.16)',
  viewer: 'rgba(8, 8, 8, 0.96)',
};

/**
 * Static dark palette used by screens that do not read `useTheme()` yet.
 * Same keys as before the redesign; values follow the new brand.
 */
export const Colors = {
  bg: DarkColors.bg,
  surface: '#1B1B1B',
  elevated: DarkColors.card,
  elevatedHover: '#2A2A2A',
  border: DarkColors.line,
  borderSubtle: '#2A2A2A',

  textPrimary: DarkColors.textPrimary,
  textSecondary: DarkColors.textSecondary,
  textMuted: '#6E6E6E',

  accent: Brand.orange,
  accentSurface: 'rgba(255, 97, 23, 0.14)',
  accentBorder: 'rgba(255, 97, 23, 0.42)',
  accentOn: Brand.white,

  danger: '#EF4444',
  dangerSurface: 'rgba(239, 68, 68, 0.14)',
  dangerBorder: 'rgba(239, 68, 68, 0.4)',

  warning: '#F59E0B',
  warningSurface: 'rgba(245, 158, 11, 0.14)',

  /** Pure white/black for text and icons drawn on top of media. */
  white: '#FFFFFF',
  black: '#000000',

  /** `bg` at increasing opacity, for badges and pills floating over thumbnails/media. */
  overlaySoft: 'rgba(20, 20, 20, 0.55)',
  overlay: 'rgba(20, 20, 20, 0.72)',
  overlayStrong: 'rgba(20, 20, 20, 0.82)',
  overlayDense: 'rgba(20, 20, 20, 0.88)',
  overlayOpaque: 'rgba(20, 20, 20, 0.9)',

  /** "Freistellen" brush trail on the canvas: keep (orange) and erase (dark). */
  brushKeep: 'rgba(255, 97, 23, 0.5)',
  brushErase: 'rgba(20, 20, 20, 0.6)',

  /** Black backdrop behind modals. */
  backdrop: 'rgba(0, 0, 0, 0.72)',
  backdropStrong: 'rgba(0, 0, 0, 0.78)',

  /** Crop editor canvas. */
  canvasBg: '#0F0F0F',
  canvasMask: 'rgba(8, 8, 8, 0.72)',
  canvasGridLine: 'rgba(255, 255, 255, 0.2)',
  /** Frame numbers on the zoomed Trimmen strip ("Bild für Bild"). */
  frameNumber: 'rgba(255, 255, 255, 0.75)',
  /** Crop handles and the default crop frame. */
  whatsapp: Brand.orange,
  /** Lighter accent for a pressed/dragged accent element. */
  accentActive: '#FF8A55',

  /** Sticker border presets (match the native renderer). */
  stickerBorderWhite: '#FFFFFF',
  stickerBorderBlack: '#111111',
} as const;

export const Radii = {
  /** Thin bars and indicators (2 px tall). */
  hair: 2,
  /** Small thumbnails and frames inside tiles. */
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  /** Cards in the redesign. */
  card: 24,
  /** Top corners of bottom sheets. */
  sheet: 28,
  pill: 999,
} as const;

export const Space = {
  /** Between a title and its subtitle, tiny badges. */
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

/**
 * Motion tokens for Reanimated (see src/motion). Spring configs are passed to
 * `withSpring`; Reanimated honours the system "remove animations" setting.
 */
/**
 * "Heavy stone": over-damped and clamped, so nothing ever overshoots or wobbles.
 * Starts with the gesture's speed and slows down evenly (~0.3 s).
 */
const HEAVY = { damping: 46, stiffness: 210, mass: 1.6, overshootClamping: true } as const;

export const Motion = {
  /**
   * Former base curve ("heavy stone"), kept for reference. Since 2026-12-04 the
   * base curve is `glide` (K3 in the micro-interaction catalogue).
   */
  heavy: HEAVY,
  /**
   * Base curve of every movement (Flori, 2026-12-04, K3 "weich auslaufend"):
   * starts quickly and eases out smoothly, no overshoot. Use `glide()` from
   * src/motion, which applies it with `withTiming`.
   */
  glide: { duration: 420, bezier: [0.2, 0.8, 0.2, 1] as const },
  /**
   * Snapping onto a detent (ruler stop, sheet open/closed, trim handle): firm and
   * short (~120 ms). Clamped, so it lands hard without any wobble.
   */
  snap: { damping: 40, stiffness: 900, mass: 1, overshootClamping: true },
  /** Press-in / release feedback. */
  press: { damping: 40, stiffness: 400, mass: 1, overshootClamping: true },
  /** Scale of a pressed button, tab or chip: barely smaller. */
  pressScale: 0.98,
  /** Scale of a pressed tile, card or large button (D2 "tief eindrücken"): clearly gives way. */
  pressScaleDeep: 0.9,
  /** Opacity of a pressed button, so it looks pushed in. */
  pressOpacity: 0.85,
  /** Rubber-band stiffness past an edge (0..1, lower = more resistance). */
  rubberBand: 0.5,
  /** A swipe commits after this share of the target distance … */
  swipeCommitFraction: 0.35,
  /** … or when released faster than this (dp/s). */
  swipeCommitVelocity: 500,
  /** Horizontal travel (dp) before a swipe takes over from a tap. */
  swipeActivate: 12,
  /** Gallery zoom: a pinch below this (log scale) does nothing yet, so a two-finger touch does not zoom. */
  zoomDeadZone: 0.03,
  /** Gallery zoom: let go past this share of the way to the next grid and the photos settle there. */
  zoomCommitAt: 0.35,
  /** Gallery zoom: after letting go the photos glide into their grid this long (ms) … */
  zoomSettleMs: 280,
  /** … on One UI's basic curve (fast start, soft end, no overshoot) … */
  zoomCurve: [0.22, 0.25, 0, 1] as const,
  /** … and the zoom layer stays over the re-laid-out list until it shows every tile, at most this long (ms). */
  zoomHandoffMaxMs: 1200,
  /** Grid drag-select: hold this long (ms) before the finger starts marking tiles. */
  dragSelectHoldMs: 280,
  /** Grid drag-select: near the top or bottom edge (dp) the list scrolls by itself … */
  dragSelectEdge: 64,
  /** … only after the finger rested there this long (ms), so sideways marking never scrolls … */
  dragSelectScrollDelayMs: 350,
  /** … at most this fast (dp/s), easing in the closer the finger is to the edge. */
  dragSelectScrollMax: 420,
  /** Ruler: a named stop holds the value while the finger is within this distance (dp). */
  rulerMagnet: 10,
  /** Ruler: how quickly a flung scale slows down (Reanimated `withDecay`, 0..1). */
  rulerDeceleration: 0.996,
  /** Ruler: the needle widens for this long when the value snaps onto a stop (ms). */
  snapPulseMs: 70,
  /** Radar wave of the running Sticker-Fang pill (L1): one wave grows this long … */
  radarWaveMs: 1400,
  /** … then the pill rests this long before the next one (about every 3 s). */
  radarPauseMs: 1600,
  /** Size of a wave at its end, relative to the icon circle. */
  radarWaveScale: 2.4,
  /** C3: delay between neighbouring diagonals when a grid builds up (ms). */
  listStaggerMs: 45,
  /** C3: only this many items take part; later ones appear at once. */
  listStaggerMax: 18,
  /** Grid/list entering and leaving items (C3, C4, C6) take this long (ms). */
  listItemMs: 300,
  /** E3: the saved sticker flies into its pack this long (ms) … */
  flightMs: 650,
  /** … after the success sheet had this long to settle (ms). */
  flightDelayMs: 250,
  /** E5: confetti bursts out for this long (ms). */
  confettiMs: 900,
  /** U1: the save button turns into a ring this long before saving starts (ms). */
  saveMorphMs: 320,
  /** Distance (dp) new tab content slides in from. */
  contentShift: 24,
  /** Cross-fade of tab content and colours (ms). */
  fadeMs: 180,
  /** Gallery month bar: it fades out this long after the last scroll. */
  scrubberHideMs: 1500,
  /** "Sticker wird erstellt" stays at least this long, so it never just flashes. */
  minProgressMs: 400,
  /** Each step of the progress ring glides this long. */
  progressStepMs: 150,
  /** A trim handle closer than this to the parked playhead jumps onto it. */
  trimSnapMs: 150,
  /** "Einmal" in the preview: how long the last frame stays before it starts again. */
  playbackHoldMs: 1200,
} as const;

/** Shadows (`boxShadow` strings). */
export const Elevation = {
  /** Orange glow under the active round tool button of the editor. */
  accentGlow: '0px 6px 16px rgba(255, 97, 23, 0.35)',
  /** Ring around a handle that is being held (Trimmen, Bild für Bild). */
  handleRing: '0px 0px 0px 4px rgba(255, 97, 23, 0.35)',
} as const;

/** Bottom sheets (src/components/ui/BottomSheet). */
/** Orange header of the main tabs (Erstellen, Packs). */
export const HeaderLayout = {
  /**
   * Height of the header's content row on every main tab (the Sticker-Fang pill
   * is this tall). Same height on both tabs, so the orange bar never changes
   * size when switching tabs; only its contents slide.
   */
  row: 60,
} as const;

export const SheetLayout = {
  /** Height of the strip at the top that closes on tap and drags the sheet. */
  grabZone: 48,
  handleWidth: 40,
  handleHeight: 5,
  /** Sheet-coloured area below a sheet, shown when it is pulled up. */
  filler: 1200,
} as const;

/** Sticker tiles (src/components/ui/StickerTile). */
export const TileLayout = {
  /** Ring inside the tile edge, not selected. */
  ring: 2,
  /** Ring inside the tile edge, selected (orange). */
  ringSelected: 3,
} as const;

/** Editor layout. */
export const EditorLayout = {
  /**
   * Minimum height of the tool area under the editor tabs. Tabs with less
   * content keep this height; a tab with more grows the sheet upward, it
   * never scrolls.
   */
  toolsHeight: 224,
} as const;

/** Font sizes in use across the app (dp). */
export const FontSize = {
  micro: 9,
  tiny: 10,
  xs: 11,
  sm: 12,
  body: 13,
  md: 14,
  lg: 15,
  xl: 16,
  title: 20,
  display: 22,
  /** Screen titles in the header ("Packs", "Einstellungen"). */
  headline: 26,
  /** Big onboarding titles. */
  hero: 30,
} as const;

export const FontWeight = {
  semibold: '600',
  bold: '700',
  heavy: '800',
  black: '900',
} as const;

/**
 * Inter, bundled in android/app/src/main/assets/fonts. On Android each weight is
 * its own family, so set `fontFamily` from here instead of `fontWeight`.
 */
export const Fonts = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semibold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
} as const;

/** Meme text fonts; same files the native renderer loads (StickerFonts.kt). */
export const MemeFonts = {
  meme: 'Oswald-SemiBold',
  klar: 'Inter-SemiBold',
  serif: 'Lora-SemiBold',
  hand: 'Kalam-Bold',
} as const;

/**
 * Fixed colours of the onboarding and empty-state illustrations (a stylised
 * screenshot with an orange subject). Same in light and dark mode.
 */
export const Illustration = {
  screen: '#2B2B2B',
  screenBar: '#1E1E1E',
  screenDot: '#4A4A4A',
  subject: '#FFB48F',
  subjectHead: '#FF8A55',
  subjectBody: '#FF7A3D',
  stickerRing: Brand.white,
  peach: '#FFC9AE',
  /** Thumbnail tiles of the gallery card, in order. */
  tiles: ['#FFC9AE', '#D6D6D6', '#FFE3D4', '#C4C4C4', '#FF9A6B', '#DEDEDE', '#3A3A3A', '#FFD2BC'],
} as const;
