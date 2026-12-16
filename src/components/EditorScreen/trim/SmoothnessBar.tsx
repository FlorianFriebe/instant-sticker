/** Shows the length guide and warns when the current trim is likely to stutter. */
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import type { Playback } from '../../../types';
import { formatSeconds } from '../crop/editorFormat';
import { smoothLimitsMs, smoothnessOf, smoothSegments } from './smoothMath';

interface SmoothnessProps {
  startMs: number;
  endMs: number;
  speed: number;
  playback: Playback;
}

export function SmoothnessLine({ durationMs, startMs, speed, playback }: Omit<SmoothnessProps, 'endMs'> & { durationMs: number }) {
  const { colors } = useTheme();
  const tone = { smooth: colors.success, ok: colors.warning, choppy: colors.danger };
  const { smoothMs, okMs } = smoothLimitsMs(speed, playback);
  return (
    <View style={[styles.track, { backgroundColor: colors.segment }]} accessible
      accessibilityLabel={`Flüssig bis ${formatSeconds(smoothMs)}, geht so bis ${formatSeconds(okMs)}.`}>
      {smoothSegments(durationMs, startMs, speed, playback).map(({ level, leftPct, widthPct }) => (
        <View key={level} style={[styles.piece, { left: `${leftPct}%`, width: `${widthPct}%`, backgroundColor: tone[level] }]} />
      ))}
    </View>
  );
}

export function SmoothnessBadge({ startMs, endMs, speed, playback }: SmoothnessProps) {
  const { colors } = useTheme();
  if (smoothnessOf(endMs - startMs, speed, playback) !== 'choppy') return null;
  return (
    <View style={styles.now}>
      <View style={[styles.dot, { backgroundColor: colors.danger }]} />
      <Text style={[styles.text, { color: colors.textPrimary }]}>ruckelt</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: TrimLayout.lengthLine, borderRadius: Radii.hair, overflow: 'hidden' },
  piece: { position: 'absolute', top: 0, bottom: 0 },
  now: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  dot: { width: Space.sm, height: Space.sm, borderRadius: Radii.pill },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
