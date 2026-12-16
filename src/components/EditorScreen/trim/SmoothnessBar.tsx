/** Shows the compact trim warning when the selected range is likely to stutter. */
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { Playback } from '../../../types';
import { smoothnessOf } from './smoothMath';

interface SmoothnessProps {
  startMs: number;
  endMs: number;
  speed: number;
  playback: Playback;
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
  now: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  dot: { width: Space.sm, height: Space.sm, borderRadius: Radii.pill },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
