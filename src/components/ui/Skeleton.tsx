/**
 * Loading placeholders: grey tiles that breathe slowly until the real content is there,
 * so screens keep their shape instead of showing an empty area or a spinner.
 */
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import { Motion, Radii, Space } from '../../theme';

/** Opacity that breathes while mounted; Reanimated stops it when Android's "remove animations" is on. */
function usePulse() {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(
      withDelay(
        Motion.fadeMs,
        withRepeat(
          withTiming(Motion.skeletonDim, { duration: Motion.skeletonPulseMs, easing: Easing.inOut(Easing.quad) }),
          -1,
          true,
        ),
      ),
    );
    return () => cancelAnimation(opacity);
  }, [opacity]);
  return useAnimatedStyle(() => ({ opacity: opacity.get() }));
}

interface SkeletonGridProps {
  columns: number;
  rows: number;
  tileSize: number;
  gap: number;
  /** When set, matches FlashList equal-width cells (paddingHorizontal + row height = tileSize + gap). */
  cellPadding?: number;
  style?: StyleProp<ViewStyle>;
}

/** Grey square tiles in the gallery's grid layout. */
export function SkeletonGrid({ columns, rows, tileSize, gap, cellPadding, style }: SkeletonGridProps) {
  const { colors } = useTheme();
  const pulse = usePulse();
  const tile = { width: tileSize, height: tileSize, backgroundColor: colors.thumb };
  if (cellPadding !== undefined) {
    const cellStyle = { flex: 1, paddingHorizontal: cellPadding, height: tileSize + gap };
    return (
      <Animated.View
        style={[style, pulse]}
        accessibilityLabel="Wird geladen"
        accessibilityRole="progressbar"
      >
        {Array.from({ length: rows }, (_, r) => (
          <View key={r} style={styles.row}>
            {Array.from({ length: columns }, (_, c) => (
              <View key={c} style={cellStyle}>
                <View style={[styles.tile, tile]} />
              </View>
            ))}
          </View>
        ))}
      </Animated.View>
    );
  }
  return (
    <Animated.View
      style={[styles.grid, { gap }, style, pulse]}
      accessibilityLabel="Wird geladen"
      accessibilityRole="progressbar"
    >
      {Array.from({ length: rows * columns }, (_, i) => (
        <View key={i} style={[styles.tile, tile]} />
      ))}
    </Animated.View>
  );
}

const PACK_PREVIEW = 52;
const LINE_H = Space.md;

/** Grey pack cards: preview square, name line and count line. */
export function SkeletonPackCards({ count }: { count: number }) {
  const { colors } = useTheme();
  const pulse = usePulse();
  return (
    <Animated.View style={[styles.cards, pulse]} accessibilityLabel="Packs werden geladen" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={[styles.preview, { backgroundColor: colors.thumb }]} />
          <View style={styles.lines}>
            <View style={[styles.line, styles.lineLong, { backgroundColor: colors.thumb }]} />
            <View style={[styles.line, styles.lineShort, { backgroundColor: colors.thumb }]} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  row: { flexDirection: 'row' },
  tile: { borderRadius: Radii.sm },
  cards: { gap: Space.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radii.card,
  },
  preview: { width: PACK_PREVIEW, height: PACK_PREVIEW, borderRadius: Radii.md },
  lines: { flex: 1, gap: Space.sm },
  line: { height: LINE_H, borderRadius: Radii.xs },
  lineLong: { width: '60%' },
  lineShort: { width: '35%' },
});
