/**
 * Instant-Sticker design tokens.
 *
 * Brand: orange #FF6117, anthracite #252525, light grey #EAEAEA. No gradients;
 * a few translucent "glass" surfaces. `LightColors` / `DarkColors` are the two
 * semantic palettes of the redesign; read the active one via `useTheme()`.
 * `Colors` is the static dark palette for screens not yet migrated to `useTheme()`.
 *
 * Colors live in src/tokens/colors.ts, motion in src/tokens/motion.ts; this file re-exports them,
 * so everything is still imported from `src/theme`.
 */
import { Brand } from './tokens/colors';

export { Brand, Colors, DarkColors, LightColors, type ThemeColors } from './tokens/colors';
export { Motion } from './tokens/motion';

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
  /** Every editor control and filter chip: concentric inside 24-dp cards. */
  control: 12,
  /** Colour squares of `ColorPanel`. */
  swatch: 6,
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
/** Shadows (`boxShadow` strings). */
export const Elevation = {
  /** Orange glow under the active round tool button of the editor. */
  accentGlow: '0px 6px 16px rgba(255, 97, 23, 0.35)',
  /** Ring around a handle that is being held (Trimmen, Bild für Bild). */
  handleRing: '0px 0px 0px 4px rgba(255, 97, 23, 0.35)',
  /** Shadow under the pipette loupe, so it stands out on any picture. */
  loupe: '0px 2px 8px rgba(0, 0, 0, 0.35)',
  /** Small round buttons floating over other controls (Trimmen: Anfang / Ende). */
  floating: '0px 2px 6px rgba(0, 0, 0, 0.25)',
  layerLift: '0px 6px 14px rgba(0, 0, 0, 0.2)',
  /** Deep ambient shadow under the floating bottom navigation pill so it lifts cleanly off photos and stickers. */
  navPill: '0px 10px 28px rgba(0, 0, 0, 0.34)',
} as const;

/** Dimensions of the editor's layer strip and anchored layer menu. */
export const LayerLayout = {
  /** Chip height plus a little room for the lifted chip while dragging. */
  stripHeight: 40,
  gap: 6,
  textChipWidth: 92,
  /** Chip of a sticker, picture or line: grip + icon. */
  iconChipWidth: 52,
  /** Extra width of the selected chip for its delete button (#308). */
  deleteRoom: 24,
  deleteSize: 20,
  chipContentGap: 3,
  dragScale: 1.06,
  /** Layer card (long press on a chip): room above its header, so header + room = the grid's head row (40). */
  cardTop: 4,
  /** Round "Seitenverhältnis" button on the seam between B and H. */
  chainSize: 24,
  chainBorder: 2,
  /** Picture of an image layer in the card's header. */
  thumb: 24,
  /** Dots under a cycling align button. */
  dot: 4,
  dotGap: 3,
} as const;

/** Compact swipe field inside the layer precision panel. */
export const ScrubFieldLayout = {
  prefixWidth: 18,
  scaleWidth: 90,
  tickPitch: 7,
  tickWidth: 1.5,
  tickSmall: 5,
  tickLarge: 9,
  needleWidth: 2.5,
  needleHeight: 14,
} as const;

/** Filter and group sizes in the sticker library. */
export const StickerLibraryLayout = {
  copyButtonHeight: 30,
  groupTile: 56,
  inactiveCopyOpacity: 0.55,
  keeperBorder: 3,
} as const;

/** Frame and geometry of the loupe shown over the editor canvas. */
export const LoupeLayout = {
  cropSize: 100,
  cropScale: 3,
  cropGap: Space.md,
  rim: 3,
} as const;

/** Compact trim tools, shared by the timeline and frame controls. */
export const TrimLayout = {
  frameWidth: 48,
  frameSelection: 2,
  stillBadge: 18,
  stillGlyph: 11,
  /** Reach of a handle around the clip's edge; drawn is only the slim white bar just inside it. */
  handleWidth: 20,
  handleGrabInner: 32,
  handleGrabOuter: 8,
  /** White handle: distance to the card's edge, width at rest and in use, dark core, free room above and below. */
  handleEdge: 5,
  handleBar: 5,
  handleBarOn: 8,
  handleCore: 2.5,
  handleInset: 9,
  /** Orange rim of the card around its pictures, and the white line. */
  cardFrame: 3,
  playLine: 2,
  /** Smoothness scale: height of the bar and its knob. */
  gaugeBar: 5,
  gaugeKnob: 11,
  /** "Zeitleiste" (#418): both tracks, as high as two grid rows and their gap. */
  tracksHeight: 78,
  /** Picture track and sound track, each this high (#344). */
  trackHeight: 38,
  trackGap: 2,
  /** "Kurven" (#420): slim edge marks, room beside and above the lines, point size and how near a finger grabs one. */
  curveEdge: 6,
  curveInset: 8,
  curvePoint: 14,
  curvePointOn: 18,
  curveGrab: 24,
} as const;

/** "Ton" (#344, #345, #419): small wave of the own sound, recording track and the recorder's round buttons. */
export const SoundLayout = {
  waveHeight: 18,
  waveBar: 3,
  waveGap: 2,
  /** Bars of the recording's track (#419), always the same number. */
  trackBars: 44,
  /** Recorder: room above the microphone (time and track) and below it … */
  recordLine: 30,
  recordBottom: 12,
  /** The microphone's size as a share of the width, so the way to both targets stays free on every screen. */
  recordShare: 0.225,
  /** … width of the columns with a round button left and right, and how far those sit from the middle at most. */
  sideColumn: 96,
  sideReach: 131,
} as const;

/** Bottom sheets (src/components/ui/BottomSheet). */
/** Orange header of the main tabs (Erstellen, Packs). */
export const HeaderLayout = {
  /**
   * Height of the header's content row on every main tab (the Sticker-Magnet pill
   * is this tall). Same height on both tabs, so the orange bar never changes
   * size when switching tabs; only its contents slide.
   */
  row: 60,
  /**
   * The lists of both tabs start this far above the header's lower edge (as much as its corners are round) and run on
   * under it, so the round corners cut them off instead of a straight line.
   */
  overlap: Radii.sheet,
} as const;

export const SheetLayout = {
  /** Height of the strip at the top that closes on tap and drags the sheet. */
  grabZone: 48,
  handleWidth: 40,
  handleHeight: 5,
  /** Sheet-coloured area below a sheet, shown when it is pulled up. */
  filler: 1200,
  /** Widest a sheet gets; on tablets it stays centred at the bottom at this width. */
  maxWidth: 560,
} as const;

/**
 * Widths on wide screens (tablets, landscape). Pages without a grid (settings, success,
 * onboarding, forms) keep their content in one centred column; big buttons and dialogs
 * stay narrow and centred instead of stretching across the screen.
 */
export const ContentLayout = {
  /** Widest a page column gets; centred on wider screens. */
  maxWidth: 640,
  /** Widest a big button (or a row of them) gets; centred. */
  buttonsMaxWidth: 400,
  /** Widest a dialog card gets; centred. */
  dialogMaxWidth: 400,
} as const;

/** Tablet side panel: the vertical handle on its inner edge (src/components/ui/SideHandle). */
export const SideLayout = {
  /** Touch strip of the handle. */
  grabWidth: 28,
  /** White tab of the handle, fixed to the panel's inner edge (half over the image). */
  tabWidth: 28,
  tabHeight: 104,
  barWidth: 5,
  barHeight: 64,
  /** Folded panel (H1): the card's tab sits right on the screen edge. */
  foldedInset: 0,
  /** Pack list beside the open pack (tablet across). */
  packListWidth: 380,
} as const;

/** Sticker tiles (src/components/ui/StickerTile). */
export const TileLayout = {
  /** Ring inside the tile edge, not selected. */
  ring: 2,
  /** Ring inside the tile edge, selected (orange). */
  ringSelected: 3,
} as const;

/**
 * Shared visual standard for every square media/sticker grid (Gallery, All Stickers, Pack Detail,
 * Gallery Picker, Search, Pack Receive). Mirrored in Android `GalleryLayoutMath.kt`.
 */
export const GridLayout = {
  /** Uniform gap between tiles (dp). */
  gap: 6,
  /** Side inset of full-width grids (dp). */
  edgeInset: Space.md,
  /** Corner radius for <= 3 columns (dp). */
  radius: Radii.md,
  /** Corner radius for 4 columns (dp; mirrored in GalleryLayoutMath.kt). */
  radiusMedium: 10,
  /** Corner radius for >= 5 columns (dp). */
  radiusDense: Radii.sm,
} as const;

/** Responsive tile corner radius matching `GalleryLayoutMath.cornerRadiusDp` in Kotlin. */
export function gridTileRadius(columns: number): number {
  'worklet';
  if (columns >= 5) return GridLayout.radiusDense;
  if (columns === 4) return GridLayout.radiusMedium;
  return GridLayout.radius;
}

/** Editor layout. */
/** "Text → Sticker" in keyboard style: emoji grid on top, source / lens / categories bar below. */
export const StickerGridLayout = {
  /** Narrowest emoji cell: 9 columns on a 358-wide phone. */
  minCell: 38,
  /** 3 rows under the element strip fill the grid exactly (#279: 4 rows when the strip is hidden). */
  rowHeight: 41,
  emoji: 26,
  /** Source and lens buttons of the bottom bar. */
  barButton: 30,
  categoryIcon: 17,
  /** Narrowest category icon before the icons scroll sideways. */
  minCategory: 22,
  dividerHeight: 22,
} as const;

export const EditorLayout = {
  /**
   * Height of the tool area under the editor tabs: the same fixed height for
   * every tab (as tall as "Text"), so switching tabs never moves the sheet.
   * Everything must fit; only the emoji and picture lists scroll inside it.
   */
  toolsHeight: 228,
} as const;

/** Visible grips and adaptive touch targets on the editor canvas, in dp. */
export const HandleSize = {
  target: 48,
  cropOuter: 32,
  cropInner: 24,
  cropPillLength: 32,
  cropPillThickness: 6,
  layerPillLength: 28,
  layerPillThickness: 10,
  horizonLength: 24,
  horizonThickness: 6,
  horizonStroke: 2,
  horizonShadow: 4,
  horizonLineTarget: 16,
} as const;

/**
 * Editor controls: one button shape for every choice in the tool tabs
 * (`EditorButton`, `ToolRow`, compact `ScrubRuler`, `ColorPanel`). See docs/Design-Regeln.md.
 */
export const Control = {
  /** Height of every button, drop button, compact ruler and search field. */
  height: 34,
  tabletMaxRow: 64,
  /** Between buttons of one row. */
  gap: 4,
  /** Between rows. */
  rowGap: 10,
  /** Grey word at the left of a `ToolRow`. */
  labelWidth: 56,
  /** Colour square of `ColorPanel` inside a row. */
  swatch: 24,
  /** Colour square of `ColorPanel` on a row of its own. */
  swatchWide: 28,
  /** Element chips above Text / Stift / Sticker (a bit taller for the orange ring). */
  chipHeight: 36,
  /** Stacked EditorButton: icon above a short word. */
  tallHeight: 48,
  /** Text / Stift / Sticker as three icons, in one row with the element strip. */
} as const;

/** Shared media/pack/library filter geometry; the visible face follows the editor control. */
export const FilterControl = {
  height: Control.height,
  touchSize: 48,
  touchInset: (48 - Control.height) / 2,
  gap: Space.xs + Space.xxs,
  iconSize: 18,
} as const;

/**
 * The grid every editor tool tab sits on (#272), like a website grid: the head row (element strip
 * or sub-tabs) at the top of the panel, then `rows` rows of `Control.height` with `Control.rowGap`
 * between them, and `bottom` free below the last row. `top` is the room between the tab bar's
 * divider and the panel. Controls use `columns` columns after the grey word (`Control.labelWidth`).
 * Big elements (dial circles, tiles, the timeline, cards) take exactly 2 or 3 rows.
 */
export const ToolGrid = {
  top: Space.md,
  headHeight: LayerLayout.stripHeight,
  rows: 4,
  bottom: Space.md,
  columns: 12,
  columnGap: Control.gap,
  twoRows: 2 * Control.height + Control.rowGap,
  threeRows: 3 * Control.height + 2 * Control.rowGap,
  bodyHeight: 4 * Control.height + 3 * Control.rowGap,
} as const;

/**
 * Editor controls on tablets: farther from the thumb, so every target is bigger
 * (44 dp instead of 34). Used through `useControl()` (src/components/ui/controlSize).
 */
export const WideControl = {
  ...Control,
  height: 44,
  gap: 6,
  rowGap: Space.sm,
  labelWidth: 64,
  swatch: 32,
  swatchWide: 34,
  chipHeight: 44,
  tallHeight: 56,
} as const;

/** Editor on tablets: side panel (across) and wide sheet (upright). */
export const WideEditor = {
  /** Tab rail at the outer edge of the side panel. */
  railWidth: 84,
  /** Settings column of the side panel (with the rail 548 dp). */
  columnWidth: 464,
  /** Upright: every tab's tool area is this tall (cards for every part), so switching tabs never jumps. */
  sheetToolsHeight: 340,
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
  /** Percent while a sticker is being made. */
  progress: 34,
} as const;

/**
 * Largest system font scale the app follows. Bigger Android font settings still
 * grow text up to this factor, so buttons, tool dials and sheets keep their shape.
 */
export const MAX_FONT_SCALE = 1.3;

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
  rund: 'Nunito-ExtraBold',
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
