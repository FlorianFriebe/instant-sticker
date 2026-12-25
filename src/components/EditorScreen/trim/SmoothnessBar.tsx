/** Shows the length guide and says how smoothly the current trim will run. */
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import type { Playback } from '../../../types';
import { formatSeconds } from '../crop/editorFormat';
import { smoothLimitsMs, smoothnessOf, smoothSegments } from './smoothMath';

const WORDS = { smooth: 'flüssig', ok: 'geht so', choppy: 'ruckelt' };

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
  const level = smoothnessOf(endMs - startMs, speed, playback);
  const tone = { smooth: colors.success, ok: colors.warning, choppy: colors.danger }[level];
  return (
    <View style={styles.now}>
      <View style={[styles.dot, { backgroundColor: tone }]} />
      <Text numberOfLines={1} style={[styles.text, { color: colors.textSecondary }]}>{WORDS[level]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: TrimLayout.lengthLine, borderRadius: Radii.hair, overflow: 'hidden' },
  piece: { position: 'absolute', top: 0, bottom: 0 },
  now: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  dot: { width: Space.sm, height: Space.sm, borderRadius: Radii.pill },
  text: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: FontSize.xs },
});
