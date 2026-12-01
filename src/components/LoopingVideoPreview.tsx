import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

interface LoopingVideoPreviewProps {
  uri: string;
  startMs: number;
  endMs: number;
  speedMultiplier?: number;
  /** Pause while preview modal is open; auto-resumes when returning to editor */
  paused?: boolean;
  /** When non-null (user is dragging Start/End handle), pause and scrub live to this timestamp */
  scrubMs?: number | null;
  onProgressMs?: (ms: number) => void;
  box: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

export const LoopingVideoPreview: React.FC<LoopingVideoPreviewProps> = ({
  uri,
  startMs,
  endMs,
  speedMultiplier = 1,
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

  // Keep playback speed in sync when user taps 0.5x / 1x / 1.5x / 2x
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/immutability
      player.playbackRate = speedMultiplier;
    } catch {
      // ignore if player not ready
    }
  }, [player, speedMultiplier]);

  // Handle pause (e.g. Preview modal open), live scrubbing, and auto-resume when returning to editor
  useEffect(() => {
    try {
      if (paused) {
        player.pause();
        return;
      }
      if (scrubMs !== null) {
        player.pause();
        const targetSec = scrubMs / 1000;
        const diff = targetSec - player.currentTime;
        if (Math.abs(diff) > 0.02) {
          player.seekBy(diff);
        }
        return;
      }

      const startSec = startMs / 1000;
      const endSec = endMs / 1000;
      if (
        player.currentTime < startSec - 0.05 ||
        player.currentTime >= endSec - 0.04
      ) {
        player.seekBy(startSec - player.currentTime);
      }
      player.play();
    } catch {
      // ignore transient seek before ready
    }
  }, [player, paused, scrubMs, startMs, endMs]);

  // Strict trimmed-range loop enforcement via both timeUpdate, playToEnd, and a 60ms guard interval
  useEffect(() => {
    if (paused || scrubMs !== null) return;

    const startSec = startMs / 1000;
    const endSec = endMs / 1000;

    const enforceRange = (currentSec: number) => {
      onProgressMs?.(currentSec * 1000);
      if (endSec > startSec + 0.05) {
        if (currentSec >= endSec - 0.03 || currentSec < startSec - 0.12) {
          try {
            player.seekBy(startSec - currentSec);
            player.play();
          } catch {
            // ignore
          }
        }
      }
    };

    const timeSub = player.addListener('timeUpdate', (payload) => {
      enforceRange(payload.currentTime);
    });

    const endSub = player.addListener('playToEnd', () => {
      try {
        player.seekBy(startSec - player.currentTime);
        player.play();
      } catch {
        // ignore
      }
    });

    const guard = setInterval(() => {
      try {
        enforceRange(player.currentTime);
      } catch {
        // ignore
      }
    }, 60);

    return () => {
      timeSub.remove();
      endSub.remove();
      clearInterval(guard);
    };
  }, [player, startMs, endMs, paused, scrubMs, onProgressMs]);

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          left: box.left,
          top: box.top,
          width: box.width,
          height: box.height,
        },
      ]}
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="fill"
        nativeControls={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    overflow: 'hidden',
  },
});
