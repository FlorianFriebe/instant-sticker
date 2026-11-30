import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

interface LoopingVideoPreviewProps {
  uri: string;
  startMs: number;
  endMs: number;
  speedMultiplier?: number;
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
  box,
}) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.timeUpdateEventInterval = 0.1;
    p.playbackRate = speedMultiplier;
    p.play();
  });

  useEffect(() => {
    try {
      const targetSec = startMs / 1000;
      const diff = targetSec - player.currentTime;
      if (Math.abs(diff) > 0.05) {
        player.seekBy(diff);
      }
      player.play();
    } catch {
      // ignore transient seek before ready
    }
  }, [player, startMs]);

  useEffect(() => {
    const sub = player.addListener('timeUpdate', (payload) => {
      const endSec = endMs / 1000;
      const startSec = startMs / 1000;
      if (endSec > startSec && payload.currentTime >= endSec) {
        player.seekBy(startSec - payload.currentTime);
      }
    });
    return () => {
      sub.remove();
    };
  }, [player, startMs, endMs]);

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
