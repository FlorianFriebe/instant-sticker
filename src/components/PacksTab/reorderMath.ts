/**
 * Dragging stickers inside the open pack (pure, tested): the order while the finger moves,
 * and which place in the grid lies under it.
 */

/**
 * The order with `moving` (in their current order) taken out and put back at place `at`
 * among the others (0 = first, past the end = last).
 */
export function moveTo(order: string[], moving: string[], at: number): string[] {
  const picked = order.filter((n) => moving.includes(n));
  if (picked.length === 0) return order;
  const rest = order.filter((n) => !moving.includes(n));
  const i = Math.max(0, Math.min(rest.length, at));
  return [...rest.slice(0, i), ...picked, ...rest.slice(i)];
}

/**
 * Place in the grid under a point (grid coordinates), counted without the `leading` tiles
 * ("+ Neu"). Gaps count to the tile on their left/above; below or right of the grid it clamps
 * to the last place. Null above or left of the grid.
 */
export function gridPlaceAt(
  x: number,
  y: number,
  g: { columns: number; tile: number; gap: number; leading: number; count: number }
): number | null {
  'worklet';
  if (x < 0 || y < 0 || g.count === 0) return null;
  const step = g.tile + g.gap;
  const col = Math.min(g.columns - 1, Math.floor(x / step));
  const row = Math.floor(y / step);
  const place = row * g.columns + col - g.leading;
  return Math.max(0, Math.min(g.count - 1, place));
}
