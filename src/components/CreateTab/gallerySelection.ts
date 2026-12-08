/** Gallery multi-select: tap order is kept, the first one opens in the editor. */
/** Most photos one multi-select takes; the inbox keeps as many (OverlayPrefs.INBOX_MAX). */
export const MAX_GALLERY_SELECTION = 100;

/** "Als Animation" takes 2 to 10 photos (Slideshow.kt MIN_PHOTOS / MAX_PHOTOS). */
export const SLIDESHOW_MIN = 2;
export const SLIDESHOW_MAX = 10;

/** True when the picked items can become one animation: 2 to 10, all still photos. */
export function canMakeSlideshow(kinds: string[]): boolean {
  return kinds.length >= SLIDESHOW_MIN && kinds.length <= SLIDESHOW_MAX && kinds.every((k) => k === 'static');
}

/** Adds `id` at the end, or takes it out when it is already picked. */
export function toggleSelected(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  if (ids.length >= MAX_GALLERY_SELECTION) return ids;
  return [...ids, id];
}

/** Where the grid sits inside the scrolled list content (px). */
export interface GridGeometry {
  /** Content y of the first row's top edge. */
  top: number;
  /** Content x of the first column's left edge. */
  left: number;
  /** Tile size plus gap, the same in both directions. */
  pitch: number;
  tileSize: number;
  columns: number;
  count: number;
}

/** Index of the tile under the content point (x, y), or null over a gap, the header or past the end. */
export function gridIndexAt(x: number, y: number, g: GridGeometry): number | null {
  if (y < g.top || x < g.left) return null;
  const col = Math.floor((x - g.left) / g.pitch);
  const row = Math.floor((y - g.top) / g.pitch);
  if (col >= g.columns) return null;
  const index = row * g.columns + col;
  return index < g.count ? index : null;
}

/**
 * Selection while dragging over the grid: every tile between `anchor` and `current`
 * (reading order) is added to `base` when `adding`, or taken out of it otherwise.
 * Added ids keep the drag order (from the anchor outwards), capped at `max`.
 */
export function dragSelection(
  base: string[],
  ids: readonly string[],
  anchor: number,
  current: number,
  adding: boolean,
  max: number = MAX_GALLERY_SELECTION
): string[] {
  const step = current >= anchor ? 1 : -1;
  const range: string[] = [];
  for (let i = anchor; step > 0 ? i <= current : i >= current; i += step) {
    const id = ids[i];
    if (id !== undefined) range.push(id);
  }
  if (!adding) return base.filter((id) => !range.includes(id));
  const out = [...base];
  for (const id of range) {
    if (out.length >= max) break;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** Short count for the selection bar: "1 Foto", "5 Fotos". */
export const pickedLabel = (n: number): string => (n === 1 ? '1 Foto' : `${n} Fotos`);

/**
 * How strongly the drag-select list scrolls at finger height `y` in a list `height` tall:
 * -1..0 near the top, 0..1 near the bottom, 0 in between. `edge` is the zone size in dp.
 */
export function edgeStrength(y: number, height: number, edge: number): number {
  if (edge <= 0 || height <= 0) return 0;
  if (y < edge) return -Math.min(1, (edge - y) / edge);
  if (y > height - edge) return Math.min(1, (y - (height - edge)) / edge);
  return 0;
}
