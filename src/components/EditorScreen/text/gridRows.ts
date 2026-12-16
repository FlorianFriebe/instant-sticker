/** Splits a list into rows for the emoji and picture grids, which scroll up and down inside the fixed tab height. */

/** How many cells of `cell` width (plus `gap` between them) fit into `width`; at least 1. */
export function cellsPerRow(width: number, cell: number, gap = 0): number {
  if (!(width > 0)) return 1;
  return Math.max(1, Math.floor((width + gap) / (cell + gap)));
}

/** The list cut into rows of `perRow` items. */
export function toRows<T>(list: readonly T[], perRow: number): T[][] {
  const n = Math.max(1, Math.floor(perRow));
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

/** One grid row of a sectioned grid, with the key of the section it belongs to. */
export interface SectionRow<K, T> {
  section: K;
  items: T[];
}

/**
 * Sections (e.g. emoji categories) one after another as rows of `perRow`, like a phone keyboard:
 * every section starts on a new row. `firstRow` says where each section starts. A section with
 * `maxRows` keeps only that many full rows (#280: "Zuletzt" is always exactly one row, never wraps).
 */
export function sectionRows<K, T>(
  sections: readonly { key: K; items: readonly T[]; maxRows?: number }[],
  perRow: number
): { rows: SectionRow<K, T>[]; firstRow: Map<K, number> } {
  const rows: SectionRow<K, T>[] = [];
  const firstRow = new Map<K, number>();
  for (const { key, items, maxRows } of sections) {
    if (items.length === 0) continue;
    firstRow.set(key, rows.length);
    const sectionRowsList = toRows(items, perRow);
    const kept = maxRows === undefined ? sectionRowsList : sectionRowsList.slice(0, Math.max(1, maxRows));
    for (const row of kept) rows.push({ section: key, items: row });
  }
  return { rows, firstRow };
}
