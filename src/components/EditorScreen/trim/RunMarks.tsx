/** "1 Durchlauf" on the timeline: a dashed line at every run's edge and its number; a tap takes that run. */
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { PressableScale } from '../../../motion';
import { Colors, Control, Fonts, FontSize, Space, TrimLayout } from '../../../theme';
import type { LoopRange } from '../../../types';
import { Text } from '../../ui/Text';

interface RunMarksProps {
  runs: LoopRange[];
  durationMs: number;
  width: number;
  height: number;
  onPick: (index: number) => void;
}

/** Narrower runs get no number: it would not fit and could not be tapped. */
const MIN_NUMBER_WIDTH = 22;
const NUMBER = 24;

export function RunMarks({ runs, durationMs, width, height, onPick }: RunMarksProps) {
  if (width <= 0 || runs.length === 0) return null;
  const x = (ms: number) => (ms / Math.max(1, durationMs)) * width;
  const edges = [...runs.map((r) => r.startMs), runs[runs.length - 1]!.endMs];
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height}>
          {edges.map((ms) => (
            <Line key={ms} x1={x(ms)} x2={x(ms)} y1={0} y2={height} stroke={Colors.white} strokeWidth={1.5} strokeDasharray="4 3" />
          ))}
        </Svg>
      </View>
      {runs.map((run, i) => (x(run.endMs - run.startMs) < MIN_NUMBER_WIDTH ? null : (
        <PressableScale key={run.startMs} accessibilityRole="button" accessibilityLabel={`Durchlauf ${i + 1} nehmen`}
          onPress={() => onPick(i)} hitSlop={Control.gap}
          style={[styles.number, { left: x((run.startMs + run.endMs) / 2) - NUMBER / 2 }]}>
          <Text style={styles.text}>{i + 1}</Text>
        </PressableScale>
      )))}
    </View>
  );
}

const styles = StyleSheet.create({
  number: {
    position: 'absolute', top: (TrimLayout.trackHeight - NUMBER) / 2, width: NUMBER, height: NUMBER,
    alignItems: 'center', justifyContent: 'center',
  },
  text: {
    fontFamily: Fonts.bold, fontSize: FontSize.md, color: Colors.white,
    textShadowColor: Colors.overlay, textShadowRadius: Space.xs,
  },
});
