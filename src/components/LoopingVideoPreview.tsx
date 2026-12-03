import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Motion } from '../theme';
import type { Playback } from '../types';

interface LoopingVideoPreviewProps {
  uri: string;
  startMs: number;
  endMs: number;
  speedMultiplier?: number;
  /** "Immer wieder", "Hin und her" or "Einmal", as the sticker will play. */
  playback?: Playback;
  /** Pause while preview modal is open; auto-resumes when returning to editor */
  paused?: boolean;
  /** When non-null (handle held, playhead dragged or parked), pause and show this time. */
  scrubMs?: number | null;
  onProgressMs?: (ms: number) => void;
  box: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

/** How often the range is checked and, for "Hin und her", how far each backward step goes. */
const TICK_MS = 50;

/**
 * Video of the trimmed range, played the way the sticker will run: loop,
 * bounce (stepped backwards, the player cannot play in reverse) or once
 * (holds the last frame, then starts again so it can be watched again).
 */
export const LoopingVideoPreview: React.FC<LoopingVideoPreviewProps> = ({
  uri,
  startMs,
  endMs,
  speedMultiplier = 1,
  playback = 'loop',
  paused = false,
  scrubMs = null,
  onProgressMs,
  box,
}) => {
  const player = useVideoPlayer(uri, (p) => {
    // We manage looping strictly within [startMs..endMs] ourselves so native loop never jumps to 0s
    p.loop = false;
    p.muted = true;
    p.timeUpdateEventInterval = 0.05;
    p.playbackRate = speedMultiplier;
    p.play();
  });

  // Keep playback speed in sync with the Tempo ruler.
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/immutability
      player.playbackRate = speedMultiplier;
    } catch {
      // ignore if player not ready
    }
  }, [player, speedMultiplier]);

  // Pause (preview open), show a fixed time (scrub / parked), or play from the range.
  useEffect(() => {
    try {
      if (paused) {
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
  }, [player, paused, scrubMs, startMs, endMs]);

  // Keep playback inside the range and run it as loop, bounce or once.
  useEffect(() => {
    if (paused || scrubMs !== null) return;
    const startSec = startMs / 1000;
    const endSec = endMs / 1000;
    if (endSec <= startSec + 0.05) return;
    let phase: 'forward' | 'backward' | 'hold' = 'forward';
    let holdUntil = 0;

    const restart = () => {
      phase = 'forward';
      player.seekBy(startSec - player.currentTime);
      player.play();
    };

    const atEnd = () => {
      if (playback === 'loop') {
        restart();
      } else if (playback === 'once') {
        player.pause();
        phase = 'hold';
        holdUntil = Date.now() + Motion.playbackHoldMs;
      } else {
        player.pause();
        phase = 'backward';
      }
    };

    const tick = () => {
      try {
        const t = player.currentTime;
        onProgressMs?.(t * 1000);
        if (phase === 'hold') {
          if (Date.now() >= holdUntil) restart();
        } else if (phase === 'backward') {
          const next = t - (TICK_MS / 1000) * speedMultiplier;
          if (next <= startSec) restart();
          else player.seekBy(next - t);
        } else if (t < startSec - 0.12) {
          restart();
        } else if (t >= endSec - 0.03) {
          atEnd();
        }
      } catch {
        // ignore transient seek before ready
      }
    };

    const timeSub = player.addListener('timeUpdate', () => {
      if (phase === 'forward') tick();
    });
    const endSub = player.addListener('playToEnd', () => {
      if (phase === 'forward') atEnd();
    });
    const guard = setInterval(tick, TICK_MS);

    return () => {
      timeSub.remove();
      endSub.remove();
      clearInterval(guard);
    };
  }, [player, startMs, endMs, paused, scrubMs, onProgressMs, playback, speedMultiplier]);

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { left: box.left, top: box.top, width: box.width, height: box.height }]}
    >
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="fill" nativeControls={false} />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    overflow: 'hidden',
  },
});
