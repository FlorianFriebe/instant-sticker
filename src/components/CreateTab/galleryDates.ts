/** "Zeitraum" of the gallery: date chips, quick ranges and month choices with their date bounds. */
import type { GalleryDateRange } from '../../types';

/** "Zeitraum" of the gallery: everything, a quick range, or one calendar month. */
export type DateChoice =
  | { kind: 'all' }
  | { kind: 'today' | 'yesterday' | 'week' | 'month30' | 'thisYear' }
  | { kind: 'month'; year: number; month: number };

export type QuickRange = Exclude<DateChoice['kind'], 'all' | 'month'>;

/** Chips over the grid, in order. */
export const DATE_CHIPS: { kind: 'all' | QuickRange; label: string }[] = [
  { kind: 'all', label: 'Alle Zeiten' },
  { kind: 'today', label: 'Heute' },
  { kind: 'week', label: '7 Tage' },
  { kind: 'month30', label: '30 Tage' },
];

/** Quick ranges in the "Zeitraum" sheet. */
export const SHEET_RANGES: { kind: QuickRange; label: string }[] = [
  { kind: 'today', label: 'Heute' },
  { kind: 'yesterday', label: 'Gestern' },
  { kind: 'week', label: '7 Tage' },
  { kind: 'month30', label: '30 Tage' },
  { kind: 'thisYear', label: 'Dieses Jahr' },
];

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

const sec = (d: Date) => Math.floor(d.getTime() / 1000);
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBefore = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);

/** Seconds range a choice stands for at `now` (local time); null = no limit. */
export function rangeOf(choice: DateChoice, now: Date): GalleryDateRange | null {
  const today = startOfDay(now);
  switch (choice.kind) {
    case 'all':
      return null;
    case 'today':
      return { fromSec: sec(today), toSec: 0 };
    case 'yesterday':
      return { fromSec: sec(daysBefore(today, 1)), toSec: sec(today) };
    case 'week':
      return { fromSec: sec(daysBefore(today, 6)), toSec: 0 };
    case 'month30':
      return { fromSec: sec(daysBefore(today, 29)), toSec: 0 };
    case 'thisYear':
      return { fromSec: sec(new Date(now.getFullYear(), 0, 1)), toSec: 0 };
    case 'month':
      return {
        fromSec: sec(new Date(choice.year, choice.month, 1)),
        toSec: sec(new Date(choice.year, choice.month + 1, 1)),
      };
  }
}

/** Label of a choice, e.g. "Heute" or "November 2026". */
export function labelOf(choice: DateChoice): string {
  if (choice.kind === 'month') return `${MONTHS[choice.month]} ${choice.year}`;
  return [...DATE_CHIPS, ...SHEET_RANGES].find((c) => c.kind === choice.kind)?.label ?? 'Alle Zeiten';
}

/** The last `count` calendar months, newest first, for the sheet ("Nov 26"). */
export function recentMonths(now: Date, count = 12): { year: number; month: number; label: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return { year: d.getFullYear(), month: d.getMonth(), label: `${MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` };
  });
}

export function sameChoice(a: DateChoice, b: DateChoice): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'month' && b.kind === 'month') return a.year === b.year && a.month === b.month;
  return true;
}
