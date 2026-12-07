/** What a home-screen widget tap asks the app to open (a tab or one sticker), parsed from the native extra. */
import type { MainTab } from './BottomNav';

/** What a homescreen-widget tap asks the app to show. */
export type WidgetRequest =
  | { kind: 'tab'; tab: MainTab }
  | { kind: 'sticker'; packId: string; fileName: string };

/** Parses "create", "packs" or "sticker:<pack>:<file>" (StickerWidgets.stickerRequest). */
export function parseWidgetRequest(value: unknown): WidgetRequest | null {
  if (value === 'create' || value === 'packs') return { kind: 'tab', tab: value };
  if (typeof value !== 'string' || !value.startsWith('sticker:')) return null;
  const rest = value.slice('sticker:'.length);
  const cut = rest.indexOf(':');
  if (cut <= 0 || cut === rest.length - 1) return null;
  return { kind: 'sticker', packId: rest.slice(0, cut), fileName: rest.slice(cut + 1) };
}
