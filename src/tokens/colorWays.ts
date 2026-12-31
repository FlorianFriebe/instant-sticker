/** The app's colours to choose from ("Farbe" in the settings): orange keeps the neutral greys, the others tint both palettes, tone on tone. */
import { Brand, DarkColors, LightColors, type ThemeColors } from './colors';

export type ColorWay = 'orange' | 'pink' | 'navy' | 'forest' | 'graphite';

interface ColorWaySpec {
  id: ColorWay;
  name: string;
  /** The colour itself: header and buttons in the light theme, the open tab of the bottom bar in both themes. */
  base: string;
  /** Lively enough for symbols on dark surfaces and on photos: the accent of the dark theme. */
  strong: string;
}

export const COLOR_WAYS: readonly ColorWaySpec[] = [
  { id: 'orange', name: 'Orange', base: Brand.orange, strong: Brand.orange },
  { id: 'pink', name: 'Pink', base: '#F2559A', strong: '#F2559A' },
  { id: 'navy', name: 'Nachtblau', base: '#22406B', strong: '#466FB5' },
  { id: 'forest', name: 'Waldgrün', base: '#1F5141', strong: '#2A7F62' },
  { id: 'graphite', name: 'Graphit', base: '#3A3D42', strong: '#6B727D' },
];

export const DEFAULT_COLOR_WAY: ColorWay = 'orange';

/** What was saved, or orange when it is missing or unknown. */
export function parseColorWay(saved: string | null | undefined): ColorWay {
  return COLOR_WAYS.find((w) => w.id === saved)?.id ?? DEFAULT_COLOR_WAY;
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `share` (0–1) of `tint` mixed into `hex`. */
export function mixColors(hex: string, tint: string, share: number): string {
  const b = channels(tint);
  const mixed = channels(hex).map((a, i) => Math.round(a * (1 - share) + b[i]! * share));
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function withAlpha(hex: string, alpha: number): string {
  return `rgba(${channels(hex).join(', ')}, ${alpha})`;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast of two colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const SMALL_TEXT = 4.5;
const onColor = (fill: string) => (contrastRatio(Brand.anthracite, fill) >= SMALL_TEXT ? Brand.anthracite : Brand.white);

/** `color`, moved towards `target` until small text in it is readable on `surface`. */
function readable(color: string, surface: string, target: string): string {
  let text = color;
  while (contrastRatio(text, surface) < SMALL_TEXT + 0.1) text = mixColors(text, target, 0.04);
  return text;
}

/** Light theme: how much of the colour goes into greys, and into the dark bars. */
const LIGHT_TINT = 0.1;
const DARK_TINT = 0.09;
const BAR_TINT = 0.12;
/** A touch lighter than `Brand.grey`, so the tinted ground is not darker than the grey was. */
const LIGHT_GROUND = '#EEEEEE';
const BAR = '#1C1C1C';
/** Bars behind a deep colour: almost black, so the tab in exactly that colour still stands out. */
const DEEP_BAR = '#0E0E0E';

function build({ id, base, strong }: ColorWaySpec, dark: boolean): ThemeColors {
  const theme = dark ? DarkColors : LightColors;
  if (id === DEFAULT_COLOR_WAY) return theme;
  const accent = dark ? strong : base;
  const accentOn = onColor(accent);
  const navOn = onColor(base);
  const deep = navOn === Brand.white;
  const ground = (hex: string) => mixColors(hex, base, dark ? DARK_TINT : LIGHT_TINT);
  const bar = mixColors(deep ? DEEP_BAR : BAR, base, BAR_TINT);
  const surfaces = dark
    ? {
        bg: ground(theme.bg),
        sheet: ground(theme.sheet),
        card: ground(theme.card),
        segment: ground(theme.segment),
        segmentOn: ground(theme.segmentOn),
        control: ground(theme.control),
        filterIdle: ground(theme.filterIdle),
        header: ground(theme.header),
        textSecondary: '#A6A6A6',
        nav: deep ? bar : mixColors(theme.nav, base, 0.04),
      }
    : {
        bg: ground(LIGHT_GROUND),
        segment: ground(LIGHT_GROUND),
        control: ground(LIGHT_GROUND),
        header: base,
        headerText: accentOn,
        controlOn: bar,
        inverse: bar,
        nav: bar,
      };
  const tinted = { ...theme, ...surfaces };
  return {
    ...tinted,
    segmentDeep: ground(theme.segmentDeep),
    line: ground(theme.line),
    thumb: ground(theme.thumb),
    toolCard: ground(theme.toolCard),
    accent,
    accentPressed: mixColors(accent, '#000000', 0.14),
    accentOn,
    accentText: readable(accent, dark ? tinted.segment : tinted.bg, dark ? Brand.white : '#000000'),
    accentSurface: withAlpha(accent, dark ? 0.16 : 0.12),
    accentOnMedia: strong,
    selection: accent,
    headerIcon: accent,
    headerButtonText: readable(base, theme.headerButton, '#000000'),
    navAccent: base,
    navAccentOn: navOn,
  };
}

const PALETTES = Object.fromEntries(
  COLOR_WAYS.map((way) => [way.id, { light: build(way, false), dark: build(way, true) }])
) as Record<ColorWay, { light: ThemeColors; dark: ThemeColors }>;

/** The finished palette of one colour, light or dark; always the same object for the same choice. */
export function paletteFor(way: ColorWay, dark: boolean): ThemeColors {
  return PALETTES[way][dark ? 'dark' : 'light'];
}
