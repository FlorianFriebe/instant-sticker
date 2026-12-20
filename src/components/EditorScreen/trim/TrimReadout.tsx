/** "Trimmen" readouts: the time bubble over a held handle and the "Bild für Bild" head. */
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { MagnifyingGlassPlus } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import { formatTime } from '../crop/editorFormat';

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

interface FrameHeadProps {
  /** Time and frame number, e.g. "Start 0:01,27 · Bild 39". */
  text: string;
}

/** Over the zoomed strip: "Bild für Bild" and where the finger is. */
export function FrameHead({ text }: FrameHeadProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.head}>
      <View style={styles.headLeft}>
        <MagnifyingGlassPlus size={14} color={colors.accent} weight="bold" />
        <Text style={[styles.headAccent, { color: colors.accentText }]}>Bild für Bild</Text>
      </View>
      <Text numberOfLines={1} style={[styles.headValue, { color: colors.textPrimary }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    top: Space.xs,
    width: BUBBLE_W,
    height: BUBBLE_H,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  head: { height: TrimLayout.readoutHeight, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headLeft: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  headAccent: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  headValue: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
