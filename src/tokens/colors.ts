/** Colour tokens: brand, the light and dark palettes and the static `Colors`. Import via `src/theme`. */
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
  /** Accent drawn on photos and dark surfaces (crop frame, handles, guides): never too dark to see. */
  accentOnMedia: string;
  /** High-contrast accent for text on light/card surfaces while surfaces keep Brand.orange. */
  accentText: string;
  /** Text and icons on top of `accent`: dark in both themes, white on orange is only 3:1. */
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
  /** Middle step of a traffic light ("geht so"), between success and danger. */
  warning: string;
  danger: string;
  /** Fill of the red button; dark enough for white text in both themes. */
  dangerFill: string;
  /** Yellow for areas such as the middle of a scale; words in that colour use `warning`. */
  warningFill: string;
  /** Inverted surfaces (snackbar, tooltips). */
  inverse: string;
  inverseText: string;
  /** Button on an inverted surface. */
  inverseAction: string;
  backdrop: string;
  /** Floating bottom navigation pill, its inactive labels and crisp rim border. */
  nav: string;
  navText: string;
  navBorder: string;
  /** The open tab in the bottom bar and the main button on dark bars: always exactly the chosen colour. */
  navAccent: string;
  navAccentOn: string;
  /** "Löschen" on a `nav` bar, which is dark in both themes. */
  navDanger: string;
  /** Placeholder behind thumbnails while they load. */
  thumb: string;
  /** Small badges (duration, GIF) drawn on top of thumbnails. */
  mediaBadge: string;
  mediaBadgeText: string;
  /** Light pill on the header (Sticker-Magnet while on) and the orange of its words, dark enough to read. */
  headerButton: string;
  headerButtonText: string;
  /** Round icon buttons on the header and their solid icons. */
  headerIconSurface: string;
  headerIconBorder: string;
  headerIcon: string;
  /** Magnet symbol in its orange circle while the Sticker-Magnet is on: white (Flori 2026-12-26), a picture, no text. */
  headerIconOn: string;
  /** Soft background behind destructive actions ("Pack löschen"). */
  dangerSurface: string;
  /** Light scrim behind unchecked check circles on top of stickers. */
  scrimSoft: string;
  /** "Stift → Radierer": see-through trail where the finger rubs out. */
  eraserTrail: string;
  /** Soft orange tint behind small accent icon buttons (refresh on the pack card). */
  accentSurface: string;
  /** Near-black background of the full-screen sticker view. */
  viewer: string;
  /** Editor buttons (`EditorButton`, compact ruler track, colour row). */
  control: string;
  /**
   * Unselected filter chip standing on the page background (gallery, packs, library).
   * In light mode `control` equals `bg`, so these chips would vanish; there they are white.
   */
  filterIdle: string;
  /** Tablet editor: the light card that groups one setting's rows (`ToolCard`). */
  toolCard: string;
  /** Selected editor button and its text. */
  controlOn: string;
  controlOnText: string;
  /** Ring around the selected colour square and the selected element chip. */
  selection: string;
  /** Gloss reflection and scan beam over stickers and previews. */
  glint: string;
  /** Soft background dim behind a lifted cutout subject. */
  cutoutScrim: string;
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
  textSecondary: '#5C5C5C',
  line: '#DFDFDF',
  handle: '#B8B8B8',
  accent: Brand.orange,
  accentPressed: Brand.orangePressed,
  accentOnMedia: Brand.orange,
  accentText: '#BC3E00',
  accentOn: Brand.anthracite,
  header: Brand.orange,
  headerText: Brand.anthracite,
  glass: 'rgba(255, 255, 255, 0.55)',
  glassBorder: 'rgba(255, 255, 255, 0.9)',
  glassOnAccent: 'rgba(255, 255, 255, 0.18)',
  glassOnAccentBorder: 'rgba(255, 255, 255, 0.45)',
  success: '#117332',
  successSurface: '#E3F6E8',
  warning: '#9A6700',
  danger: '#C5221F',
  dangerFill: '#C5221F',
  warningFill: '#F5B83D',
  inverse: Brand.anthracite,
  inverseText: Brand.white,
  inverseAction: 'rgba(255, 255, 255, 0.16)',
  backdrop: 'rgba(0, 0, 0, 0.45)',
  nav: Brand.anthracite,
  navText: '#BDBDBD',
  navBorder: 'rgba(255, 255, 255, 0.14)',
  navAccent: Brand.orange,
  navAccentOn: Brand.anthracite,
  navDanger: '#F87171',
  thumb: '#D6D6D6',
  mediaBadge: 'rgba(0, 0, 0, 0.55)',
  mediaBadgeText: Brand.white,
  headerButton: Brand.white,
  headerButtonText: '#C84200',
  headerIconSurface: Brand.white,
  headerIconBorder: Brand.white,
  headerIcon: Brand.orange,
  headerIconOn: Brand.white,
  dangerSurface: 'rgba(217, 48, 37, 0.1)',
  scrimSoft: 'rgba(0, 0, 0, 0.25)',
  eraserTrail: 'rgba(128, 128, 128, 0.55)',
  accentSurface: 'rgba(255, 97, 23, 0.12)',
  viewer: 'rgba(12, 12, 12, 0.94)',
  control: Brand.grey,
  filterIdle: Brand.white,
  toolCard: '#F6F6F6',
  controlOn: Brand.anthracite,
  controlOnText: Brand.white,
  selection: Brand.orange,
  glint: 'rgba(255, 255, 255, 0.28)',
  cutoutScrim: 'rgba(0, 0, 0, 0.6)',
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
  line: '#3A3A3A',
  handle: '#666666',
  accent: Brand.orange,
  accentPressed: Brand.orangePressed,
  accentOnMedia: Brand.orange,
  accentText: Brand.orange,
  accentOn: Brand.anthracite,
  header: '#222222',
  headerText: '#F2F2F2',
  glass: 'rgba(255, 255, 255, 0.07)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassOnAccent: 'rgba(255, 255, 255, 0.07)',
  glassOnAccentBorder: 'rgba(255, 255, 255, 0.14)',
  success: '#4ADE80',
  successSurface: 'rgba(74, 222, 128, 0.14)',
  warning: '#F5B83D',
  danger: '#F87171',
  dangerFill: '#C5221F',
  warningFill: '#F5B83D',
  inverse: '#F2F2F2',
  inverseText: '#141414',
  inverseAction: 'rgba(0, 0, 0, 0.1)',
  backdrop: 'rgba(0, 0, 0, 0.6)',
  nav: '#2E2E2E',
  navText: '#BDBDBD',
  navBorder: 'rgba(255, 255, 255, 0.12)',
  navAccent: Brand.orange,
  navAccentOn: Brand.anthracite,
  navDanger: '#F87171',
  thumb: '#2E2E2E',
  mediaBadge: 'rgba(0, 0, 0, 0.55)',
  mediaBadgeText: Brand.white,
  headerButton: '#F2F2F2',
  headerButtonText: '#C84200',
  headerIconSurface: 'rgba(255, 255, 255, 0.07)',
  headerIconBorder: 'rgba(255, 255, 255, 0.14)',
  headerIcon: Brand.orange,
  headerIconOn: Brand.white,
  dangerSurface: 'rgba(239, 68, 68, 0.16)',
  scrimSoft: 'rgba(0, 0, 0, 0.25)',
  eraserTrail: 'rgba(128, 128, 128, 0.55)',
  accentSurface: 'rgba(255, 97, 23, 0.16)',
  viewer: 'rgba(8, 8, 8, 0.96)',
  control: '#2E2E2E',
  filterIdle: '#2E2E2E',
  toolCard: '#282828',
  controlOn: '#F2F2F2',
  controlOnText: '#141414',
  selection: Brand.orange,
  glint: 'rgba(255, 255, 255, 0.16)',
  cutoutScrim: 'rgba(0, 0, 0, 0.66)',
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
  textMuted: '#8C8C8C',

  accentOn: Brand.anthracite,

  danger: '#F87171',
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

  /** "Freistellen" pen on the canvas: what goes (red), drawn see-through; what stays is `accentOnMedia`. */
  brushErase: '#E5322D',

  /** Black backdrop behind modals. */
  backdrop: 'rgba(0, 0, 0, 0.72)',
  backdropStrong: 'rgba(0, 0, 0, 0.78)',

  /** Crop editor canvas. */
  canvasBg: '#0F0F0F',
  canvasMask: 'rgba(8, 8, 8, 0.72)',
  canvasGridLine: 'rgba(255, 255, 255, 0.2)',

  /** Sticker border presets (match the native renderer). */
  stickerBorderWhite: '#FFFFFF',
  stickerBorderBlack: '#111111',
} as const;
