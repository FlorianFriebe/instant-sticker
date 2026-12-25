/** Colour helpers for the custom colour picker (pure, no React). */

/** "#RRGGBB" plus opacity (0..1) as "#AARRGGBB" for the native renderer. */
export function hexWithAlpha(hex: string, opacity: number): string {
  const a = Math.round(clamp01(opacity) * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `#${a}${hex.replace('#', '').toUpperCase()}`;
}

/** "#RRGGBB" or "rgba(r, g, b, a)" (theme tokens) as "#AARRGGBB" for native views. */
export function argbOf(color: string): string {
  const m = /^rgba?\(([^)]+)\)$/.exec(color);
  if (!m) return hexWithAlpha(color, 1);
  const [r = 0, g = 0, b = 0, a = 1] = m[1]!.split(',').map(Number);
  const hex = [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  return hexWithAlpha(`#${hex}`, a);
}

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** "#abc123" / "ABC123" → "#ABC123"; null when it is not a 6-digit hex colour. */
export function normalizeHex(value: string): string | null {
  const hex = value.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(hex) ? `#${hex.toUpperCase()}` : null;
}

/** HSL (h 0–360, s and l 0–1) → "#RRGGBB". */
export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

/** "#RRGGBB" → HSL (h 0–360, s and l 0–1). */
export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const n = normalizeHex(hex) ?? '#000000';
  const r = parseInt(n.slice(1, 3), 16) / 255;
  const g = parseInt(n.slice(3, 5), 16) / 255;
  const b = parseInt(n.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) * 60 : max === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return { h, s, l };
}

/** Picker model: hue 0–360 and shade 0–1 (0 = white, 0.5 = pure colour, 1 = black). */
export function pickerToHex(hue: number, shade: number): string {
  return hslToHex(hue, 1, 1 - clamp01(shade));
}

export function hexToPicker(hex: string): { hue: number; shade: number } {
  const { h, l } = hexToHsl(hex);
  return { hue: h, shade: 1 - l };
}

/** True when dark marks (icons, text) read better on this colour than white ones. */
export function isLightColor(hex: string): boolean {
  const n = normalizeHex(hex) ?? '#000000';
  const r = parseInt(n.slice(1, 3), 16) / 255;
  const g = parseInt(n.slice(3, 5), 16) / 255;
  const b = parseInt(n.slice(5, 7), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 0.6;
}
