import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { Motion, Radii } from '../../theme';

const PIECES = 22;
const PIECE = 8;
/** Burst radius range (dp). */
const NEAR = 60;
const FAR = 130;

interface ConfettiProps {
  /** Changing this number fires a new burst; 0 = none yet. */
  burst: number;
}

/**
 * Small confetti burst from the centre of its parent (E5). Only for special
 * moments: the first sticker, a full pack. Draws nothing until it fires.
 */
export function Confetti({ burst }: ConfettiProps) {
  const { colors } = useTheme();
  const t = useSharedValue(0);
  useEffect(() => {
    if (burst === 0) return;
    t.set(0);
    t.set(withTiming(1, { duration: Motion.confettiMs, easing: Easing.out(Easing.cubic) }));
  }, [burst, t]);
  // Fixed pseudo-random spread so every burst looks alike and renders stay pure.
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * Math.PI * 2 + ((i * 37) % 10) / 20;
        const dist = NEAR + ((i * 53) % (FAR - NEAR));
        const color = [colors.accent, colors.textPrimary, colors.success][i % 3]!;
        return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, spin: (i % 2 ? 1 : -1) * (180 + i * 20), color };
      }),
    [colors.accent, colors.textPrimary, colors.success]
  );
  if (burst === 0) return null;
  return (
    <View pointerEvents="none" style={styles.layer}>
      {pieces.map((p, i) => (
        <Piece key={i} t={t} {...p} />
      ))}
    </View>
  );
}

interface PieceProps {
  t: SharedValue<number>;
  dx: number;
  dy: number;
  spin: number;
  color: string;
}

function Piece({ t, dx, dy, spin, color }: PieceProps) {
  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      opacity: p === 0 || p === 1 ? 0 : 1 - p * p,
      transform: [{ translateX: dx * p }, { translateY: dy * p + 40 * p * p }, { rotate: `${spin * p}deg` }],
    };
  });
  return <Animated.View style={[styles.piece, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  piece: { position: 'absolute', width: PIECE, height: PIECE, borderRadius: Radii.xs },
});
