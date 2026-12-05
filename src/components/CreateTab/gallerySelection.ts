/** Gallery multi-select: tap order is kept, the first one opens in the editor. */
export const MAX_GALLERY_SELECTION = 20;

/** Adds `id` at the end, or takes it out when it is already picked. */
export function toggleSelected(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  if (ids.length >= MAX_GALLERY_SELECTION) return ids;
  return [...ids, id];
}
