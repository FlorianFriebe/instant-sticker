/** "Trimmen" readouts: the time bubble over a held handle and the start, length and end row. */
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { formatSeconds, formatTime } from '../crop/editorFormat';

/** Size of the time bubble over a held trim handle. */
const BUBBLE_W = 76;
const BUBBLE_H = 24;

interface TrimTimeBubbleProps {
  ms: number;
  /** Handle centre on the strip. */
  x: number;
  width: number;
}

/** Time over the held trim handle (like the Samsung Galerie). */
export function TrimTimeBubble({ ms, x, width }: TrimTimeBubbleProps) {
  const { colors } = useTheme();
  const left = Math.min(Math.max(0, x - BUBBLE_W / 2), Math.max(0, width - BUBBLE_W));
  return (
    <View pointerEvents="none" style={[styles.bubble, { left, backgroundColor: colors.inverse }]}>
      <Text style={[styles.bubbleText, { color: colors.inverseText }]}>{formatTime(ms, 2)}</Text>
    </View>
  );
}

interface TrimLengthRowProps {
  startMs: number;
  endMs: number;
}

/** Under the strip: start time, clip length, end time. */
export function TrimLengthRow({ startMs, endMs }: TrimLengthRowProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.edge, { color: colors.textSecondary }]}>{formatTime(startMs, 2)}</Text>
      <Text style={[styles.length, { color: colors.textPrimary }]}>{`Länge ${formatSeconds(endMs - startMs)}`}</Text>
      <Text style={[styles.edge, { color: colors.textSecondary }]}>{formatTime(endMs, 2)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    top: -(BUBBLE_H + Space.xs),
    width: BUBBLE_W,
    height: BUBBLE_H,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: Space.md },
  edge: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  length: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
});
