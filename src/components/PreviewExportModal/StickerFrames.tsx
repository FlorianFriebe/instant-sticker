import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

interface StickerFramesProps {
  frames: string[];
  /** From useFrameLoop. */
  activeFrameIdx: number;
  size: number;
}

/**
 * Sticker frames stacked on top of each other; only the active one is opaque.
 * Toggling opacity avoids the reload flicker of swapping an Image source.
 */
export const StickerFrames: React.FC<StickerFramesProps> = ({
  frames,
  activeFrameIdx,
  size,
}) => (
  <View style={{ width: size, height: size }}>
    {frames.map((uri, i) => (
      <Image
        key={`${uri}_${i}`}
        source={{ uri }}
        fadeDuration={0}
        style={[
          styles.layer,
          { width: size, height: size, opacity: i === activeFrameIdx ? 1 : 0 },
        ]}
        resizeMode="contain"
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
