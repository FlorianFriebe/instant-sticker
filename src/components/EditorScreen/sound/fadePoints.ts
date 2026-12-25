/** Turns "Einblenden" and "Ausblenden" of older projects into points on the volume curve (#420). No React. */
import type { CurvePoint, EditorSoundDraft, StickerStyleConfig } from '../../../types';
import { isBounce } from '../trim/playbackMath';
import { timeMap } from '../trim/curveMath';

type Trimmed = Pick<StickerStyleConfig, 'trimStartMs' | 'trimEndMs' | 'speedMultiplier' | 'tempoPoints' | 'playback' | 'reverse'>;

/** The sound of an animated sticker with its fades as points; anything without fades stays as it is. */
export function withVolumePoints(sound: EditorSoundDraft | undefined, style: Trimmed): EditorSoundDraft | undefined {
  if (!sound || sound.volumePoints || (!sound.extras.fadeInMs && !sound.extras.fadeOutMs)) return sound;
  const { fadeInMs, fadeOutMs } = sound.extras;
  const { placement: p } = sound;
  const from = Math.max(style.trimStartMs, p.shiftMs, p.linked ? 0 : p.fromMs);
  const to = Math.min(style.trimEndMs, p.linked ? Infinity : p.toMs);
  // The fades were counted in sticker time, the points stand on the clip.
  const times = timeMap(style.tempoPoints ?? [], style.speedMultiplier, from, to);
  // Played backwards the sticker begins at the end of the clip; "Hin & her" ends where it began.
  const backwards = style.reverse === true;
  const rise = backwards ? fadeOutMs : fadeInMs;
  const fall = backwards ? fadeInMs : fadeOutMs;
  const both = Math.max(fadeInMs, fadeOutMs);
  const bounce = isBounce(style.playback);
  const lead = bounce ? (backwards ? 0 : both) : rise;
  const tail = bounce ? (backwards ? both : 0) : fall;
  const fits = Math.min(1, times.totalMs / Math.max(1, lead + tail + 1));
  const at = (playedMs: number) => Math.round(times.sourceAt(playedMs));
  const volumePoints: CurvePoint[] = [
    ...(lead > 0 ? [{ ms: Math.round(from), value: 0 }, { ms: at(lead * fits), value: 100 }] : []),
    ...(tail > 0 ? [{ ms: at(times.totalMs - tail * fits), value: 100 }, { ms: Math.round(to), value: 0 }] : []),
  ];
  return { ...sound, volumePoints, extras: { ...sound.extras, fadeInMs: 0, fadeOutMs: 0 } };
}

/** The same for a still image, whose sound plays forwards from handle to handle. */
export function withStillVolumePoints(sound: EditorSoundDraft | undefined): EditorSoundDraft | undefined {
  if (!sound) return sound;
  const { fromMs, toMs } = sound.placement;
  return withVolumePoints(sound, { trimStartMs: fromMs, trimEndMs: toMs, speedMultiplier: 1, playback: 'loop' });
}
