/** German number formatting for the editor (pure, no React). */

const trimZeros = (s: string) => s.replace(/0+$/, '').replace(/[.,]$/, '');

/** 1.25 → "1,25×", 1 → "1×", 0.5 → "0,5×". */
export function formatSpeed(speed: number): string {
  return `${trimZeros(speed.toFixed(2)).replace('.', ',')}×`;
}

/** 2400 → "2,4 s". */
export function formatSeconds(ms: number): string {
  return `${(Math.max(0, ms) / 1000).toFixed(1).replace('.', ',')} s`;
}

/** 65000 → "1:05". */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/** Length of the clip after trimming and changing the tempo. */
export function playbackLengthMs(startMs: number, endMs: number, speed: number): number {
  return speed > 0 ? Math.max(0, endMs - startMs) / speed : 0;
}

/** 10.5 → "10,5", 24 → "24" (one decimal at most). */
export function formatNumber(value: number): string {
  return trimZeros(value.toFixed(1)).replace('.', ',');
}

/** 1270 → "0:01,27" (2 decimals) or "0:01,3" (1 decimal). */
export function formatTime(ms: number, decimals: 1 | 2): string {
  const total = Math.max(0, ms) / 1000;
  const m = Math.floor(total / 60);
  const sec = (total - m * 60).toFixed(decimals);
  const [whole = '0', frac] = sec.split('.');
  return `${m}:${whole.padStart(2, '0')},${frac}`;
}
