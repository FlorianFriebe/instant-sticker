/**
 * Figma-Clean Dark Mode Design Tokens (8pt spacing grid, crisp 1px hairlines,
 * deep neutral graphite surfaces, single WhatsApp-Emerald accent).
 */
export const Colors = {
  bg: '#0E0F12',
  surface: '#16181D',
  elevated: '#20232B',
  elevatedHover: '#282C36',
  border: '#2C303A',
  borderSubtle: '#22262E',

  textPrimary: '#F3F4F6',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',

  accent: '#22C55E',
  accentSurface: 'rgba(34, 197, 94, 0.14)',
  accentBorder: 'rgba(34, 197, 94, 0.42)',
  accentOn: '#052E16',

  danger: '#EF4444',
  dangerSurface: 'rgba(239, 68, 68, 0.14)',
  dangerBorder: 'rgba(239, 68, 68, 0.4)',

  warning: '#F59E0B',
  warningSurface: 'rgba(245, 158, 11, 0.14)',

  /** Pure white/black for text and icons drawn on top of media. */
  white: '#FFFFFF',
  black: '#000000',

  /** `bg` at increasing opacity, for badges and pills floating over thumbnails/media. */
  overlaySoft: 'rgba(14, 15, 18, 0.55)',
  overlay: 'rgba(14, 15, 18, 0.72)',
  overlayStrong: 'rgba(14, 15, 18, 0.82)',
  overlayDense: 'rgba(14, 15, 18, 0.88)',
  overlayOpaque: 'rgba(14, 15, 18, 0.9)',

  /** Black backdrop behind modals. */
  backdrop: 'rgba(0, 0, 0, 0.72)',
  backdropStrong: 'rgba(0, 0, 0, 0.78)',

  /** Crop editor canvas. */
  canvasBg: '#0A0E13',
  canvasMask: 'rgba(5, 8, 12, 0.72)',
  canvasGridLine: 'rgba(255, 255, 255, 0.2)',
  /** WhatsApp brand green, used for crop handles and the default crop frame. */
  whatsapp: '#25D366',
  /** Lighter accent for a pressed/dragged accent element. */
  accentActive: '#4ADE80',

  /** Sticker border presets (match the native renderer). */
  stickerBorderWhite: '#FFFFFF',
  stickerBorderBlack: '#111111',
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const Space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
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
} as const;

export const FontWeight = {
  semibold: '600',
  bold: '700',
  heavy: '800',
  black: '900',
} as const;
