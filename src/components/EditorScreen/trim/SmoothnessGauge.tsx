/** "Flüssig" (#460): how long the sticker plays and where that stands on a green, yellow and red scale. */
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Colors, Control, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import type { Playback } from '../../../types';
import { LabelText } from '../../ui/Text';
import { OK_SHARE, playedMs, scalePosition, SMOOTH_SHARE, smoothnessOf } from './smoothMath';

const WORDS = { smooth: 'flüssig', ok: 'geht so', choppy: 'ruckelt' };
const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

interface SmoothnessGaugeProps {
  startMs: number;
  endMs: number;
  /** Mean tempo of the range. */
  speed: number;
  playback: Playback;
}

/** Only shows, nothing to tap; as wide as one of three columns. */
export function SmoothnessGauge({ startMs, endMs, speed, playback }: SmoothnessGaugeProps) {
  const { colors } = useTheme();
  const clipMs = endMs - startMs;
  const level = smoothnessOf(clipMs, speed, playback);
  const tone = { smooth: colors.success, ok: colors.warning, choppy: colors.danger };
  const length = seconds(playedMs(clipMs, speed, playback));
  const knob = TrimLayout.gaugeKnob;
  return (
    <View style={styles.cell} accessible accessibilityRole="text" accessibilityLabel={`Sticker ${length} lang, ${WORDS[level]}`}>
      <View style={styles.words}>
        <LabelText style={[styles.length, { color: colors.textPrimary }]}>{length}</LabelText>
        <LabelText style={[styles.word, { color: tone[level] }]}>{WORDS[level]}</LabelText>
      </View>
      <View style={styles.scale}>
        <View style={[styles.piece, { flex: SMOOTH_SHARE, backgroundColor: tone.smooth }]} />
        <View style={[styles.piece, { flex: OK_SHARE, backgroundColor: colors.warningFill }]} />
        <View style={[styles.piece, { flex: 1 - SMOOTH_SHARE - OK_SHARE, backgroundColor: tone.choppy }]} />
        <View style={styles.way}>
          <View style={[styles.knob, {
            left: `${scalePosition(clipMs, speed, playback) * 100}%`, marginLeft: -knob / 2, backgroundColor: colors.controlOn, borderColor: colors.sheet,
          }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, height: Control.height, justifyContent: 'center', gap: Space.xs, paddingHorizontal: Space.xs },
  words: { flexDirection: 'row', justifyContent: 'space-between', gap: Space.xs },
  length: { flexShrink: 0, fontFamily: Fonts.bold, fontSize: FontSize.sm },
  word: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  scale: { height: TrimLayout.gaugeBar, flexDirection: 'row', gap: Space.xxs },
  piece: { borderRadius: Radii.pill },
  /** The knob stays on the scale at both ends. */
  way: { position: 'absolute', top: 0, bottom: 0, left: TrimLayout.gaugeKnob / 2, right: TrimLayout.gaugeKnob / 2, justifyContent: 'center' },
  knob: { position: 'absolute', width: TrimLayout.gaugeKnob, height: TrimLayout.gaugeKnob, borderRadius: Radii.pill, borderWidth: 2, boxShadow: `0 0 2px ${Colors.overlay}` },
});
