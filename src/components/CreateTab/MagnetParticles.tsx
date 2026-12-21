/**
 * Stream of small dots that the running Sticker-Magnet pulls into its poles, so you can see from
 * which side it attracts. Sits at the poles; every dot flies in from the right, speeding up.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Motion, Radii } from '../../theme';
import { makeParticles, type Particle, particlePose } from './magnetAttractMath';

interface MagnetParticlesProps {
  /** Shared loop 0..1 of the stream. */
  loop: SharedValue<number>;
  /** 0 = hidden, 1 = visible (fades the whole stream in and out). */
  visible: SharedValue<number>;
  /** Pole position inside the parent (dp). */
  x: number;
  y: number;
  /** How far right the furthest dot starts (dp). */
  reach: number;
  color: string;
}

/** The dots fan out this far above and below the line through the poles. */
const SPREAD_DEG = 16;

export function MagnetParticles({ loop, visible, x, y, reach, color }: MagnetParticlesProps) {
  const particles = React.useMemo(
    () => makeParticles(Motion.magnetParticles, reach * 0.45, reach, SPREAD_DEG),
    [reach]
  );
  const layer = useAnimatedStyle(() => ({ opacity: visible.get() }));
  return (
    <Animated.View pointerEvents="none" style={[styles.origin, { left: x, top: y }, layer]}>
      {particles.map((p) => (
        <Dot key={`${p.fromX.toFixed(1)}:${p.fromY.toFixed(1)}`} particle={p} loop={loop} color={color} />
      ))}
    </Animated.View>
  );
}

function Dot({ particle, loop, color }: { particle: Particle; loop: SharedValue<number>; color: string }) {
  const animated = useAnimatedStyle(() => {
    const pose = particlePose(loop.get(), particle);
    return {
      opacity: pose.opacity,
      transform: [{ translateX: pose.x }, { translateY: pose.y }, { scale: pose.scale }],
    };
  });
  const half = particle.size / 2;
  return (
    <Animated.View
      style={[
        styles.dot,
        { width: particle.size, height: particle.size, left: -half, top: -half, backgroundColor: color },
        animated,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', width: 0, height: 0 },
  dot: { position: 'absolute', borderRadius: Radii.pill },
});
