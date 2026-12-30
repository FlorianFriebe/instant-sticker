/**
 * State of the sticker's sound (#344): source (Aus / Original / Datei / Aufnahme), its waveform,
 * where it sits under the video, volume and the finer settings, the built sound for the preview,
 * and the sound file that goes with the sticker when it is saved.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppActive } from '../../../app/useAppActive';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import type { CurvePoint, EditorSoundDraft, Playback, SoundInfo, StickerSoundOptions, VoiceEffect } from '../../../types';
import { timeMap } from '../trim/curveMath';
import { isBounce } from '../trim/playbackMath';
import { useSoundPlayback } from './useSoundPlayback';
import {
  canFit,
  clampShift,
  fitPlacement,
  followTrim,
  MAX_SOUND_MS,
  moveSoundEdge,
  moveWindow,
  slideInWindow,
  stillWindow,
  soundLengthMs,
  soundSegment,
  startPlacement,
  unlink,
  type SoundPlacement,
} from './soundTrackMath';

export type SoundSource = 'off' | 'original' | 'file' | 'recording';

/** "⋯ Ton-Einstellungen" (#347). */
export interface SoundExtras {
  fadeInMs: number;
  fadeOutMs: number;
  normalize: boolean;
  denoise: boolean;
  pitch: number;
  /** "Stimme klar". */
  clear?: boolean;
  effect?: VoiceEffect;
}

export const DEFAULT_SOUND_EXTRAS: SoundExtras = { fadeInMs: 0, fadeOutMs: 0, normalize: true, denoise: false, pitch: 0 };

const NO_POINTS: CurvePoint[] = [];
const NOOP = () => {};
const WAVE_BUCKETS = 96;
const BUILD_DELAY_MS = 350;

interface StickerSoundInput {
  /** Length of the video (ms); unused for a still image. */
  videoDurationMs: number;
  /** Video, GIF or screen recording: the sound sits under the frames. */
  animated: boolean;
  trimStartMs: number;
  trimEndMs: number;
  speed: number;
  /** "Kurven": tempo and volume along the clip, kept with the editor's undo steps. */
  tempoPoints?: CurvePoint[];
  volumePoints?: CurvePoint[];
  onVolumePoints?: (points: CurvePoint[]) => void;
  playback: Playback;
  reverse: boolean;
  /** The preview runs (not parked, editor visible): the sound plays along. */
  playing: boolean;
  /** A video preview runs: the sound follows its clock (`followPicture`) instead of its own loop. */
  followsPicture?: boolean;
  /** Video whose own sound "Original" offers (the video itself, or the one a still frame came from). */
  ownSoundUri: string | null;
  defaultSoundEnabled?: boolean;
  savedSoundUri?: string | null;
  restored?: EditorSoundDraft;
}

type RecipeInput = Pick<StickerSoundInput, 'trimStartMs' | 'trimEndMs' | 'speed' | 'playback' | 'reverse' | 'animated' | 'tempoPoints' | 'volumePoints'> & {
  /** The sound is a finished sticker sound: tempo, direction and length are already in it. */
  baked?: boolean;
};

/** A finished sticker sound runs as it is. */
function asBaked(input: RecipeInput): RecipeInput {
  if (!input.animated) return { ...input, baked: true };
  // Its time is the sticker's, so the volume points move to where they play.
  const times = timeMap(input.tempoPoints ?? [], input.speed, input.trimStartMs, input.trimEndMs);
  const volumePoints = input.volumePoints?.map((p) => ({ ...p, ms: input.trimStartMs + times.playedAt(p.ms) }));
  return { ...input, speed: 1, tempoPoints: [], volumePoints, reverse: false, playback: 'loop', baked: true };
}

/** Recipe for the native sound builder, or null when nothing should sound. */
export function soundOptions(
  uri: string | null,
  info: SoundInfo | null,
  placement: SoundPlacement,
  input: RecipeInput,
  volume: number,
  extras: SoundExtras
): StickerSoundOptions | null {
  if (!uri || !info?.hasSound) return null;
  const seg = input.animated
    ? soundSegment(placement, input.trimStartMs, input.trimEndMs, info.durationMs)
    : { startMs: placement.fromMs, endMs: Math.min(placement.toMs, placement.fromMs + MAX_SOUND_MS), padMs: 0 };
  if (!seg) return null;
  // Points stand on the clip, or on the sound itself under a still image.
  const originMs = input.animated ? input.trimStartMs : seg.startMs;
  const fromStart = (points: CurvePoint[] = []) => points.map((p) => ({ ...p, ms: p.ms - originMs }));
  return {
    uri,
    startMs: seg.startMs,
    endMs: seg.endMs,
    padStartMs: seg.padMs,
    ...(input.animated && !input.baked ? { lengthMs: Math.round(input.trimEndMs - input.trimStartMs) } : {}),
    volume,
    speed: input.animated ? input.speed : 1,
    reverse: input.animated && input.reverse,
    bounce: input.animated && isBounce(input.playback),
    ...(input.animated && placement.tempo && placement.tempo !== 1 ? { stretch: placement.tempo } : {}),
    ...extras,
    ...(input.animated && input.tempoPoints?.length ? { tempoPoints: fromStart(input.tempoPoints) } : {}),
    ...(input.volumePoints?.length ? { volumePoints: fromStart(input.volumePoints) } : {}),
  };
}

export function useStickerSound(input: StickerSoundInput) {
  const { animated, trimStartMs, trimEndMs, ownSoundUri, defaultSoundEnabled = true, volumePoints = NO_POINTS, onVolumePoints = NOOP } = input;
  // The actual pack attachment is authoritative: a removed sound must not come back.
  // On crash recovery there is no pack attachment parameter, so the draft itself is authoritative.
  const [restored] = useState(() => (input.savedSoundUri === null && !input.restored?.silenced) ||
    (input.savedSoundUri && input.restored?.source === 'off') ? undefined : input.restored);
  const [initialSourceUri] = useState(() => restored?.source === 'original' ? ownSoundUri : restored?.uri ?? null);
  const [source, setSource] = useState<SoundSource>(restored?.source ?? 'off');
  const [uri, setUri] = useState<string | null>(initialSourceUri);
  const [info, setInfo] = useState<SoundInfo | null>(null);
  /** The video's own sound, looked at once when the editor opens. */
  const [ownInfo, setOwnInfo] = useState<SoundInfo | null>(null);
  const [placement, setPlacement] = useState<SoundPlacement>(() => restored?.placement ?? startPlacement(true, trimStartMs, trimEndMs));
  /** The trim the placement belongs to: an unlinked sound follows every change of it. */
  const [seenTrim, setSeenTrim] = useState({ startMs: trimStartMs, endMs: trimEndMs });
  if (animated && (seenTrim.startMs !== trimStartMs || seenTrim.endMs !== trimEndMs)) {
    const next = { startMs: trimStartMs, endMs: trimEndMs };
    setSeenTrim(next);
    setPlacement(followTrim(placement, seenTrim, next, info ? soundLengthMs(placement, info.durationMs) : 0));
  }
  const [volume, setVolume] = useState(restored?.volume ?? 100);
  const [extras, setExtras] = useState<SoundExtras>(restored?.extras ?? DEFAULT_SOUND_EXTRAS);
  /** Preview stays quiet (speaker button); the sticker still gets its sound. */
  const [muted, setMuted] = useState(false);
  /** Speaker of the timeline: the sticker itself gets no sound, the settings stay. */
  const [silenced, setSilenced] = useState(restored?.silenced === true);
  const [built, setBuilt] = useState<{ key: string; uri: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const touched = useRef(input.savedSoundUri !== undefined || restored !== undefined);
  const [initialSound] = useState(input.savedSoundUri);
  const userChose = useRef(false);
  const [initialKey, setInitialKey] = useState<string | null>(null);
  const [chosen, setChosen] = useState(false);
  const bakedExtras = { ...DEFAULT_SOUND_EXTRAS, normalize: false };
  const [readingSaved, setReadingSaved] = useState(Boolean(initialSound));
  // Restore the private source and its recipe. For an older project or an unreadable
  // source, the byte-identical exported sound remains available as a fallback.
  useEffect(() => {
    if (!initialSourceUri && !initialSound) return;
    let live = true;
    void (async () => {
      if (initialSourceUri && restored && restored.source !== 'off') {
        const found = await WaStickerBridge.getSoundInfo(initialSourceUri, WAVE_BUCKETS);
        if (!live || userChose.current) return;
        if (found.hasSound) {
          setInfo(found);
          const recipeInput = restored.baked ? asBaked(input) : input;
          const recipe = soundOptions(initialSourceUri, found, restored.placement, recipeInput, restored.volume, restored.extras);
          setInitialKey(recipe ? JSON.stringify(recipe) : null);
          setReadingSaved(false);
          return;
        }
      }
      if (!initialSound) {
        setFailed(true);
        setReadingSaved(false);
        return;
      }
      const found = await WaStickerBridge.getSoundInfo(initialSound, WAVE_BUCKETS);
      if (!live || userChose.current) return;
      setReadingSaved(false);
      if (!found.hasSound) {
        setFailed(true);
        return;
      }
      setSource('file');
      setUri(initialSound);
      setInfo(found);
      const initialPlacement = animated ? startPlacement(false, trimStartMs, trimEndMs) : stillWindow(found.durationMs);
      setPlacement(initialPlacement);
      setExtras(bakedExtras);
      setVolume(100);
      // Its volume curve is in the finished sound already.
      if (input.volumePoints?.length) onVolumePoints(NO_POINTS);
      const recipe = soundOptions(initialSound, found, initialPlacement, asBaked({ ...input, volumePoints: [] }), 100, bakedExtras);
      setInitialKey(recipe ? JSON.stringify(recipe) : null);
    })();
    return () => { live = false; };
    // These are the settings at editor entry, not changes made by the user after opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "Original" is on by default when the video has sound (not for a still frame taken from it).
  useEffect(() => {
    if (!ownSoundUri) return;
    let live = true;
    void WaStickerBridge.getSoundInfo(ownSoundUri, WAVE_BUCKETS).then((found) => {
      if (!live) return;
      setOwnInfo(found);
      if (found.hasSound && !touched.current && animated && defaultSoundEnabled) {
        setSource('original');
        setUri(ownSoundUri);
        setInfo(found);
      }
    });
    return () => { live = false; };
  }, [ownSoundUri, animated, defaultSoundEnabled]);

  const baked = uri !== null && (uri === initialSound || (restored?.baked === true && uri === initialSourceUri));
  const recipeInput = baked ? asBaked(input) : input;
  const options = source === 'off' ? null : soundOptions(uri, info, placement, recipeInput, volume, extras);
  const key = options ? JSON.stringify(options) : null;

  // Build the sound a moment after the last change, for the preview and a quick save.
  useEffect(() => {
    if (!options || !key || (!chosen && initialSound && key === initialKey)) return;
    let live = true;
    const t = setTimeout(() => {
      WaStickerBridge.buildStickerSound(options)
        .then((res) => {
          if (!live) return;
          setFailed(false);
          setBuilt(res ? { key, uri: res.uri } : null);
        })
        .catch(() => { if (live) setFailed(true); });
    }, BUILD_DELAY_MS);
    return () => { live = false; clearTimeout(t); };
    // options is derived from key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, chosen, initialKey, initialSound]);

  const laneMs = info ? soundLengthMs(placement, info.durationMs) : 0;
  const laneInfo = useMemo(() => (source === 'off' || !info ? null : { ...info, durationMs: laneMs }), [source, info, laneMs]);

  const appActive = useAppActive();
  const keepExact = !chosen && initialSound !== undefined && initialSound !== null && key !== null && key === initialKey;
  const ready = keepExact ? initialSound ?? null : built && built.key === key ? built.uri : null;
  const followPicture = useSoundPlayback(appActive && input.playing && !muted && !silenced ? ready : null, input.followsPicture === true);

  /** The last own sound, so "Eigener Ton" and "Rückgängig" bring it back as it was. */
  const [kept, setKept] = useState<{ source: SoundSource; uri: string; info: SoundInfo; placement: SoundPlacement; volumePoints: CurvePoint[]; deleted: boolean } | null>(null);
  const isOwn = source === 'file' || source === 'recording';
  const keep = (deleted: boolean) => {
    if (isOwn && uri && info) setKept({ source, uri, info, placement, volumePoints, deleted });
  };

  /** What was there before the last recording, until that is kept. */
  const [before, setBefore] = useState<{ source: SoundSource; uri: string | null; info: SoundInfo | null; placement: SoundPlacement; volumePoints: CurvePoint[] } | null>(null);

  /** 'silent' = there is no sound in the chosen file. */
  const choose = async (next: SoundSource, nextUri?: string): Promise<'ok' | 'none' | 'silent'> => {
    if (next === 'off' || next === 'original') keep(false);
    touched.current = true;
    setSilenced(false);
    if (next === 'off') {
      onVolumePoints(NO_POINTS);
      userChose.current = true;
      setChosen(true);
      setSource('off');
      return 'ok';
    }
    if (next === 'original') {
      if (!ownSoundUri || !ownInfo?.hasSound) return 'none';
      userChose.current = true;
      setChosen(true);
      setSource('original');
      if (source !== 'original') onVolumePoints(NO_POINTS);
      setUri(ownSoundUri);
      setInfo(ownInfo);
      setPlacement(animated ? startPlacement(true, trimStartMs, trimEndMs) : stillWindow(ownInfo.durationMs));
      return 'ok';
    }
    const picked = nextUri ?? (next === 'file' ? await WaStickerBridge.pickAudioFile().catch(() => null) : null);
    if (!picked) return 'none';
    const found = await WaStickerBridge.getSoundInfo(picked, WAVE_BUCKETS);
    if (!found.hasSound) {
      setFailed(true);
      return 'silent';
    }
    if (next === 'recording') setBefore({ source, uri, info, placement, volumePoints });
    userChose.current = true;
    setChosen(true);
    setSource(next);
    onVolumePoints(NO_POINTS);
    setUri(picked);
    setInfo(found);
    setPlacement(animated ? startPlacement(false, trimStartMs, trimEndMs) : stillWindow(found.durationMs));
    return 'ok';
  };

  return {
    source,
    draft: {
      source,
      uri: source === 'file' || source === 'recording' ? uri : null,
      placement,
      volume,
      ...(volumePoints.length > 0 ? { volumePoints } : {}),
      extras,
      ...(baked ? { baked: true } : {}),
      ...(silenced ? { silenced: true } : {}),
    } satisfies EditorSoundDraft,
    /** Has the video a sound of its own ("Original" possible). */
    hasOwnSound: ownInfo?.hasSound === true,
    checkingOwnSound: ownSoundUri !== null && ownInfo === null,
    info: source === 'off' ? null : info,
    /** The same for the timeline: as long as the sound runs at its own tempo. */
    laneInfo,
    placement,
    volume,
    volumePoints,
    setVolumePoints: (points: CurvePoint[]) => { touched.current = true; onVolumePoints(points); },
    extras,
    muted,
    silenced,
    failed,
    /** For the video preview: where in the sticker the picture is (ms), null while it stands still. */
    followPicture,
    /** Built sound for the current settings, or null while it is made. */
    builtUri: ready,
    choose,
    /** Trash: the own sound is gone, but can still be brought back with `restoreOwn`. */
    removeOwn: () => {
      void choose('off');
      keep(true);
    },
    /** The new recording is not wanted: what was there before comes back. True when that is an own sound. */
    takeBackRecording: (): boolean => {
      haptic('snap');
      if (!before) return false;
      setSource(before.source);
      setUri(before.uri);
      setInfo(before.info);
      setPlacement(before.placement);
      onVolumePoints(before.volumePoints);
      setBefore(null);
      return before.source === 'file' || before.source === 'recording';
    },
    /** An own sound chosen before, set aside for "Original" or "Kein Ton". */
    canRestoreOwn: !isOwn && kept !== null && !kept.deleted,
    restoreOwn: () => {
      if (!kept) return;
      userChose.current = true;
      setSilenced(false);
      setChosen(true);
      setSource(kept.source);
      setUri(kept.uri);
      setInfo(kept.info);
      setPlacement(kept.placement);
      onVolumePoints(kept.volumePoints);
      setKept(null);
    },
    setVolume: (v: number) => { touched.current = true; setVolume(v); },
    setExtras: (patch: Partial<SoundExtras>) => setExtras((e) => ({ ...e, ...patch })),
    toggleMuted: () => setMuted((m) => !m),
    toggleSilenced: () => { touched.current = true; setSilenced((m) => !m); },
    /** "Einpassen" would change the sound's length (never for the video's own sound). */
    canFit: animated && !baked && info !== null && (source === 'file' || source === 'recording') &&
      canFit(placement, info.durationMs, trimStartMs, trimEndMs),
    fit: () => {
      if (!info) return;
      haptic('snap');
      setPlacement(fitPlacement(info.durationMs, trimStartMs, trimEndMs));
    },
    toggleLinked: () => {
      haptic('snap');
      setPlacement((p) => (p.linked ? unlink(p, trimStartMs, trimEndMs) : { ...p, linked: true }));
    },
    /** Slides the unlinked sound so its time 0 sits at video time [shiftMs]. */
    slide: (shiftMs: number) =>
      setPlacement((p) => slideInWindow(p, shiftMs, soundLengthMs(p, info?.durationMs ?? 0))),
    moveEdge: (edge: 'start' | 'end', ms: number) =>
      setPlacement((p) => animated
        ? moveSoundEdge(p, edge, ms, trimEndMs, Infinity, trimStartMs)
        : moveSoundEdge(p, edge, ms, info?.durationMs ?? 0, MAX_SOUND_MS)),
    /** "Genau ±0,1 s" (#347): the sound a little earlier or later (still image: the window). */
    nudge: (deltaMs: number) => {
      haptic('tick');
      setPlacement((p) => animated && !p.linked
        ? slideInWindow(p, p.shiftMs + deltaMs, soundLengthMs(p, info?.durationMs ?? 0))
        : animated
        ? { ...p, shiftMs: clampShift(p.shiftMs + deltaMs, soundLengthMs(p, info?.durationMs ?? 0), input.videoDurationMs) }
        : moveWindow(p, p.fromMs - deltaMs, info?.durationMs ?? 0));
    },
    /** Still image (#346): drags the 10-s window inside a longer recording to start at [fromMs]. */
    moveWindow: (fromMs: number) => setPlacement((p) => moveWindow(p, fromMs, info?.durationMs ?? 0)),
    /** The sound for "Speichern": built now if the preview has not finished; null = none. */
    async forSave(): Promise<string | null> {
      if (silenced) return null;
      if (!userChose.current && (readingSaved || (source === 'off' && initialSound))) {
        return initialSound ?? null;
      }
      if (ready) return ready;
      if (source === 'off' || !uri) return null;
      const found = info ?? await WaStickerBridge.getSoundInfo(uri, WAVE_BUCKETS);
      if (!found.hasSound) {
        if (!userChose.current && initialSound) return initialSound;
        throw new Error('Der gewählte Ton konnte nicht gelesen werden.');
      }
      const recipe = options ?? soundOptions(uri, found, placement, recipeInput, volume, extras);
      if (!recipe) return null;
      const res = await WaStickerBridge.buildStickerSound(recipe);
      if (!res) throw new Error('Der gewählte Ton konnte nicht gespeichert werden.');
      return res.uri;
    },
  };
}

export type StickerSound = ReturnType<typeof useStickerSound>;
