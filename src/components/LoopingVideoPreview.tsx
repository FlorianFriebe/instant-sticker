import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

interface LoopingVideoPreviewProps {
  uri: string;
  startMs: number;
  endMs: number;
  speedMultiplier?: number;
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
  scrubMs = null,
  onProgressMs,
  box,
}) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.timeUpdateEventInterval = 0.06;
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

  // Live scrubbing when dragging Start or End handle; resume loop on release
  useEffect(() => {
    try {
      if (scrubMs !== null) {
        player.pause();
        const targetSec = scrubMs / 1000;
        const diff = targetSec - player.currentTime;
        if (Math.abs(diff) > 0.02) {
          player.seekBy(diff);
        }
      } else {
        const startSec = startMs / 1000;
        const endSec = endMs / 1000;
        if (player.currentTime < startSec || player.currentTime >= endSec) {
          player.seekBy(startSec - player.currentTime);
        }
        player.play();
      }
    } catch {
      // ignore transient seek before ready
    }
  }, [player, scrubMs, startMs, endMs]);

  useEffect(() => {
    const sub = player.addListener('timeUpdate', (payload) => {
      if (scrubMs !== null) return;
      const currentMs = payload.currentTime * 1000;
      onProgressMs?.(currentMs);
      const endSec = endMs / 1000;
      const startSec = startMs / 1000;
      if (endSec > startSec && payload.currentTime >= endSec) {
        player.seekBy(startSec - payload.currentTime);
      }
    });
    return () => {
      sub.remove();
    };
  }, [player, startMs, endMs, scrubMs, onProgressMs]);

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
