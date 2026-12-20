/** Pure id operations for the order of a photo animation: move, remove, drop target and the reorder actions. */
import { SLIDESHOW_MIN } from './gallerySelection';

/** Moves `id` to position `to` (clamped); every other id keeps its relative order. Unknown id: unchanged copy. */
export function moveById(ids: readonly string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0) return [...ids];
  const target = Math.max(0, Math.min(ids.length - 1, Math.round(to)));
  const out = ids.filter((x) => x !== id);
  out.splice(target, 0, id);
  return out;
}

/** Moves `id` by `delta` places (-1 = one towards the front). Stops at both ends. */
export function moveByOffset(ids: readonly string[], id: string, delta: number): string[] {
  const from = ids.indexOf(id);
  return from < 0 ? [...ids] : moveById(ids, id, from + delta);
}

/** The ids without `id`. */
export function removeById(ids: readonly string[], id: string): string[] {
  return ids.filter((x) => x !== id);
}

/** Where a thumbnail lands when dragged `dx` px sideways from slot `from` (slots are `pitch` px apart). */
export function dropIndex(from: number, dx: number, pitch: number, count: number): number {
  if (pitch <= 0 || count <= 0) return from;
  return Math.max(0, Math.min(count - 1, from + Math.round(dx / pitch)));
}

/** Items in the order of `ids`; ids without an item are skipped, items not named in `ids` are dropped. */
export function orderByIds<T extends { id: string }>(items: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(items.map((it) => [it.id, it] as const));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** Reorder actions a thumbnail offers screen readers; null where there is nowhere to go. */
export function moveActions(index: number, count: number): { front: boolean; back: boolean } {
  return { front: index > 0, back: index < count - 1 };
}

/** Why the animation cannot be made yet (shown in the order sheet), or null when it can. */
export function orderBlockedHint(count: number): string | null {
  return count >= SLIDESHOW_MIN ? null : 'Für eine Animation brauchst du mindestens 2 Fotos.';
}
