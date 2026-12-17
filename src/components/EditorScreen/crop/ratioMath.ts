/** Ratio buttons of "Zuschnitt → Verhältnis" (#299): own values per button, Hoch/Quer and the "Motiv" frame. */
import type { AspectLock, NormalizedCrop } from '../../../types';
import { CUSTOM_ASPECT_MAX, RATIO_PILLS } from '../editorOptions';

export interface Ratio {
  w: number;
  h: number;
}

/** "4:5" → {4, 5}; null for 'free' or anything unreadable. */
export function parseRatio(lock: AspectLock | string): Ratio | null {
  const m = /^(\d+):(\d+)$/.exec(lock);
  if (!m) return null;
  const w = Number(m[1]);
  const h = Number(m[2]);
  return w > 0 && h > 0 ? { w, h } : null;
}

export const ratioLock = ({ w, h }: Ratio): AspectLock => `${w}:${h}`;

/** Upright form of a ratio (W ≤ H), as the buttons show it. */
export const upright = ({ w, h }: Ratio): Ratio => (w <= h ? { w, h } : { w: h, h: w });

/** The lock a button sets: its upright value, turned for "Quer". */
export function pillLock(value: AspectLock, landscape: boolean): AspectLock {
  const r = parseRatio(value);
  if (!r) return value;
  const up = upright(r);
  return ratioLock(landscape ? { w: up.h, h: up.w } : up);
}

/** Whether the current lock belongs to this button (upright or turned). */
export function pillMatches(value: AspectLock, lock: AspectLock): boolean {
  const a = parseRatio(value);
  const b = parseRatio(lock);
  if (!a || !b) return false;
  const ua = upright(a);
  const ub = upright(b);
  return ua.w === ub.w && ua.h === ub.h;
}

/** Hoch/Quer of a lock; null for 'free' and square ratios (the switch has no effect there). */
export function lockOrientation(lock: AspectLock): 'portrait' | 'landscape' | null {
  const r = parseRatio(lock);
  if (!r || r.w === r.h) return null;
  return r.w < r.h ? 'portrait' : 'landscape';
}

/** The lock turned by 90° (4:5 ↔ 5:4); 'free' stays. */
export function swapLock(lock: AspectLock): AspectLock {
  const r = parseRatio(lock);
  return r ? ratioLock({ w: r.h, h: r.w }) : lock;
}

/** One side of an own ratio stepped by `delta`, kept in 1..CUSTOM_ASPECT_MAX. */
export function stepRatio(r: Ratio, side: 'w' | 'h', delta: number): Ratio {
  const v = Math.min(CUSTOM_ASPECT_MAX, Math.max(1, r[side] + delta));
  return { ...r, [side]: v };
}

/** Saved own values of the four buttons; unreadable or missing entries fall back to the default. */
export function parsePills(raw: string | null): AspectLock[] {
  let list: unknown = null;
  try {
    list = raw ? JSON.parse(raw) : null;
  } catch {
    list = null;
  }
  return RATIO_PILLS.map((def, i) => {
    const v = Array.isArray(list) ? list[i] : null;
    return typeof v === 'string' && parseRatio(v) ? v as AspectLock : def;
  });
}

/**
 * "Motiv" (#300): a crop around the subject box (normalized, margin included), widened to the
 * ratio `lock` around the subject's centre and kept inside the picture.
 */
export function subjectCrop(box: NormalizedCrop, lock: AspectLock, mediaW: number, mediaH: number): NormalizedCrop {
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
  const x = clamp01(box.x);
  const y = clamp01(box.y);
  const width = Math.min(1 - x, Math.max(0, box.width));
  const height = Math.min(1 - y, Math.max(0, box.height));
  const r = parseRatio(lock);
  if (!r || mediaW <= 0 || mediaH <= 0) return { x, y, width, height };
  // Target width/height in normalized units: (w * mediaW) / (h * mediaH) = r.w / r.h.
  const k = (r.w / r.h) * (mediaH / mediaW);
  let w = width;
  let h = height;
  if (w / Math.max(h, 1e-9) < k) w = h * k;
  else h = w / k;
  // Too big for the picture: shrink both, keeping the ratio.
  const fit = Math.min(1, 1 / Math.max(w, 1e-9), 1 / Math.max(h, 1e-9));
  w *= fit;
  h *= fit;
  const cx = x + width / 2;
  const cy = y + height / 2;
  return {
    x: Math.min(1 - w, Math.max(0, cx - w / 2)),
    y: Math.min(1 - h, Math.max(0, cy - h / 2)),
    width: w,
    height: h,
  };
}
