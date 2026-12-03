import type { LoadedMedia } from '../../types';

type LabelMedia = Pick<LoadedMedia, 'kind' | 'durationMs'> & { isFavorite?: boolean };

/** Whole seconds as German words for TalkBack ("5 Sekunden", "1 Minute 3 Sekunden"). */
export function spokenDuration(ms: number | undefined): string {
  const total = Math.max(0, Math.round((ms ?? 0) / 1000));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  const parts: string[] = [];
  if (min > 0) parts.push(min === 1 ? '1 Minute' : `${min} Minuten`);
  if (sec > 0 || min === 0) parts.push(sec === 1 ? '1 Sekunde' : `${sec} Sekunden`);
  return parts.join(' ');
}

/** What TalkBack reads for a gallery or inbox tile, e.g. "Video, 5 Sekunden, Favorit". */
export function mediaLabel(item: LabelMedia): string {
  const kind =
    item.kind === 'gif' ? 'GIF' : item.kind === 'static' ? 'Bild' : `Video, ${spokenDuration(item.durationMs)}`;
  return item.isFavorite ? `${kind}, Favorit` : kind;
}
