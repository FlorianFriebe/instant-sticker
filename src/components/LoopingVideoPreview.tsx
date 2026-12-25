import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useAppActive } from '../app/useAppActive';
import { Motion } from '../theme';
import type { Playback } from '../types';
import type { TimeMap } from './EditorScreen/trim/curveMath';
import { playsOnce } from './EditorScreen/trim/playbackMath';
import { soundPositionMs, type RunLeg } from './EditorScreen/sound/soundClock';

interface LoopingVideoPreviewProps {
  uri: string;
  /** The trimmed range and its tempo, also along a curve (#420). */
  timing: TimeMap;
  /** "Immer wieder", "Hin und her" or "Einmal", as the sticker will play. */
  playback?: Playback;
  /** "Rückwärts": every run goes from the end to the start. */
  reverse?: boolean;
  /** Pause while preview modal is open; auto-resumes when returning to editor */
  paused?: boolean;
  /** When non-null (handle held, playhead dragged or parked), pause and show this time. */
  scrubMs?: number | null;
  onProgressMs?: (ms: number) => void;
  /** Where in the sticker the picture is (ms), or null while it stands still; the sound follows it. */
  onRunMs?: (ms: number | null) => void;
  box: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

/** How often the range is checked and, for "Hin und her", how often a backward frame is shown. */
const TICK_MS = 33;
/** Along a tempo curve the player hears about a new tempo from this change on (share). */
const RATE_STEP = 0.03;

/**
 * Video of the trimmed range, played the way the sticker will run: loop,
 * bounce or once (holds the last frame, then starts again so it can be watched again),
 * forwards or backwards. Backward runs seek in the player's scrubbing mode along a clock of
 * its own, because the player cannot play in reverse and reports seeks late.
 */
export const LoopingVideoPreview: React.FC<LoopingVideoPreviewProps> = ({
  uri,
  timing,
  playback = 'loop',
  reverse = false,
  paused = false,
  scrubMs = null,
  onProgressMs,
  onRunMs,
  box,
}) => {
  const { startMs, endMs } = timing;
  const player = useVideoPlayer(uri, (p) => {
    // We manage looping strictly within [startMs..endMs] ourselves so native loop never jumps to 0s
    p.loop = false;
    p.muted = true;
    p.timeUpdateEventInterval = 0.05;
    p.playbackRate = timing.tempoAt(startMs);
    p.play();
  });

  // Start with the right tempo; along a curve the tick below follows it.
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/immutability
      player.playbackRate = timing.tempoAt(player.currentTime * 1000);
    } catch {
      // ignore if player not ready
    }
  }, [player, timing]);

  const appActive = useAppActive();
  const effectivePaused = paused || !appActive;

  // Pause (preview open or app in background), show a fixed time (scrub / parked), or play from the range.
  useEffect(() => {
    try {
      if (effectivePaused) {
        player.pause();
        return;
      }
      if (scrubMs !== null) {
        player.pause();
        const diff = scrubMs / 1000 - player.currentTime;
        if (Math.abs(diff) > 0.02) player.seekBy(diff);
        return;
      }
      const startSec = startMs / 1000;
      const endSec = endMs / 1000;
      if (player.currentTime < startSec - 0.05 || player.currentTime >= endSec - 0.04) {
        player.seekBy(startSec - player.currentTime);
      }
      player.play();
    } catch {
      // ignore transient seek before ready
    }
  }, [player, effectivePaused, scrubMs, startMs, endMs]);

  // Keep playback inside the range and run it as loop, bounce or once.
  useEffect(() => {
    if (effectivePaused || scrubMs !== null) return;
    const startSec = startMs / 1000;
    const endSec = endMs / 1000;
    if (endSec <= startSec + 0.05) return;
    let phase: 'forward' | 'backward' | 'hold' = 'forward';
    let holdUntil = 0;
    /** Backward run: when it started and from which time of the sticker (ms). */
    let backStartedAt = 0;
    let backFrom = timing.totalMs;

    const range = { timing, playback, reverse };
    const report = (sec: number, leg: RunLeg) => onRunMs?.(soundPositionMs(sec * 1000, leg, range));

    const scrubbing = (on: boolean) => {
      player.scrubbingModeOptions = { scrubbingModeEnabled: on };
    };

    const forward = () => {
      if (phase === 'backward') scrubbing(false);
      phase = 'forward';
      player.currentTime = startSec;
      player.play();
    };
    const backward = (from: number) => {
      player.pause();
      phase = 'backward';
      backStartedAt = Date.now();
      backFrom = timing.playedAt(from * 1000);
      scrubbing(true);
    };
    const hold = () => {
      if (phase === 'backward') scrubbing(false);
      player.pause();
      phase = 'hold';
      onRunMs?.(null);
      holdUntil = Date.now() + Motion.playbackHoldMs;
    };
    /** A new run: from the start, or from the end when it plays backwards. */
    const restart = () => (reverse ? backward(endSec) : forward());

    // The run in the sticker's own direction ended: repeat, hold, or turn round.
    const runEnded = (at: number) => {
      if (playback === 'loop') restart();
      else if (playback === 'once') hold();
      else if (reverse) forward();
      else backward(at);
    };

    /** The way back of "Hin & her" is done as well. */
    const bothEnded = () => (playsOnce(playback) ? hold() : restart());

    const tick = () => {
      try {
        if (phase === 'backward') {
          // Own clock: the player's time trails the seeks, so stepping from it stutters.
          const next = timing.sourceAt(backFrom - (Date.now() - backStartedAt)) / 1000;
          if (next <= startSec) {
            if (reverse) runEnded(startSec);
            else bothEnded();
          } else {
            onProgressMs?.(next * 1000);
            report(next, 'backward');
            player.currentTime = next;
          }
          return;
        }
        const t = player.currentTime;
        onProgressMs?.(t * 1000);
        if (phase === 'hold') {
          if (Date.now() >= holdUntil) restart();
        } else if (t < startSec - 0.12) {
          restart();
        } else if (t >= endSec - 0.03) {
          atForwardEnd();
        } else if (player.playing) {
          const rate = timing.tempoAt(t * 1000);
          if (Math.abs(rate / player.playbackRate - 1) > RATE_STEP) player.playbackRate = rate;
          report(t, 'forward');
        }
      } catch {
        // ignore transient seek before ready
      }
    };
    // Forwards is the sticker's own run, or (backwards + bounce) the way back.
    const atForwardEnd = () => (reverse ? bothEnded() : runEnded(Math.min(player.currentTime, endSec)));

    if (reverse) restart();

    const timeSub = player.addListener('timeUpdate', () => {
      if (phase === 'forward') tick();
    });
    const endSub = player.addListener('playToEnd', () => {
      if (phase === 'forward') atForwardEnd();
    });
    const guard = setInterval(tick, TICK_MS);

    return () => {
      timeSub.remove();
      endSub.remove();
      clearInterval(guard);
      onRunMs?.(null);
      if (phase === 'backward') {
        try {
          scrubbing(false);
        } catch {
          // player already released
        }
      }
    };
  }, [player, timing, startMs, endMs, effectivePaused, scrubMs, onProgressMs, onRunMs, playback, reverse]);

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { left: box.left, top: box.top, width: box.width, height: box.height }]}
    >
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="fill" nativeControls={false} surfaceType="textureView" />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    overflow: 'hidden',
  },
});
