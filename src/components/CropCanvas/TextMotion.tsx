import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import type { TextAnim } from '../../types';
import { textAnimEffect } from './textAnimMath';

interface TextMotionProps {
  anim: TextAnim | undefined;
  /** Position in the loop, 0..1. */
  progress: SharedValue<number>;
  /** Size of the text box in dp. */
  width: number;
  height: number;
  children: React.ReactNode;
}

/**
 * Plays "Text → Effekt" on the drawn text in the editor, like the sticker will.
 * "Wörter" is shown as a reveal from left to right: the picture of the text is
 * one image, so it cannot be cut word by word here.
 */
export const TextMotion: React.FC<TextMotionProps> = ({ anim, progress, width, height, children }) => {
  const moveStyle = useAnimatedStyle(() => {
    const e = textAnimEffect(anim, progress.get());
    return { opacity: e.alpha, transform: [{ rotate: `${e.rotation}deg` }, { scale: e.scale }] };
  });
  // The clip reaches one box beyond each side, so outlines and wide lines are never cut off.
  const clipStyle = useAnimatedStyle(() => {
    const share = anim === 'words' ? textAnimEffect(anim, progress.get()).words : 1;
    return { width: width * (share >= 1 ? 3 : 1 + share) };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, moveStyle]}>
      <Animated.View style={[styles.clip, { left: -width, top: -height, height: height * 3 }, clipStyle]}>
        <Animated.View style={[styles.inner, { left: width, top: height, width, height }]}>{children}</Animated.View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  clip: { position: 'absolute', overflow: 'hidden' },
  inner: { position: 'absolute' },
});
