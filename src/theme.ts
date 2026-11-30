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
