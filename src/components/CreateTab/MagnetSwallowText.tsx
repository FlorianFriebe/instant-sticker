/**
 * Text of the Sticker-Magnet pill that the magnet swallows: every letter is its own view and flies,
 * nearest first, into the poles while `pull` runs (and back out of them when it runs backwards).
 */
import { type LayoutChangeEvent, type StyleProp, StyleSheet, type TextStyle, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { Motion } from '../../theme';
import { LabelText } from '../ui/Text';
import { letterPose, letterPull } from './magnetAttractMath';

export interface SwallowLine {
  text: string;
  style: StyleProp<TextStyle>;
}

interface MagnetSwallowTextProps {
  lines: SwallowLine[];
  /** Position on the pull timeline in ms (0 = at rest, end = every letter swallowed). */
  pull: SharedValue<number>;
  /** Where the poles are, relative to this block's left edge (dp, usually negative). */
  poleX: number;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const EMPTY: Box = { x: 0, y: 0, w: 0, h: 0 };

export function MagnetSwallowText({ lines, pull, poleX }: MagnetSwallowTextProps) {
  const block = useSharedValue(0);
  return (
    <View
      style={styles.block}
      onLayout={(e: LayoutChangeEvent) => block.set(e.nativeEvent.layout.height)}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {lines.map((line) => (
        <Line key={line.text} line={line} pull={pull} poleX={poleX} block={block} />
      ))}
    </View>
  );
}

interface LineProps {
  line: SwallowLine;
  pull: SharedValue<number>;
  poleX: number;
  block: SharedValue<number>;
}

function Line({ line, pull, poleX, block }: LineProps) {
  const row = useSharedValue(0);
  return (
    <View style={styles.row} onLayout={(e: LayoutChangeEvent) => row.set(e.nativeEvent.layout.y)}>
      {Array.from(line.text).map((ch, i) => (
        // Letters of one line never move between renders, so the index is a stable key.
        <Glyph key={i} ch={ch} index={i} style={line.style} pull={pull} poleX={poleX} row={row} block={block} />
      ))}
    </View>
  );
}

interface GlyphProps {
  ch: string;
  index: number;
  style: StyleProp<TextStyle>;
  pull: SharedValue<number>;
  poleX: number;
  row: SharedValue<number>;
  block: SharedValue<number>;
}

function Glyph({ ch, index, style, pull, poleX, row, block }: GlyphProps) {
  const box = useSharedValue<Box>(EMPTY);
  const animated = useAnimatedStyle(() => {
    const b = box.get();
    const p = letterPull(pull.get(), index, Motion.magnetLetterStaggerMs, Motion.magnetLetterMs);
    const pose = letterPose(p, poleX - (b.x + b.w / 2), block.get() / 2 - (row.get() + b.y + b.h / 2));
    return {
      opacity: pose.opacity,
      transform: [{ translateX: pose.translateX }, { translateY: pose.translateY }, { scale: pose.scale }],
    };
  });
  return (
    <Animated.View
      style={animated}
      onLayout={(e: LayoutChangeEvent) => {
        const { x, y, width, height } = e.nativeEvent.layout;
        box.set({ x, y, w: width, h: height });
      }}
    >
      <LabelText numberOfLines={undefined} style={style}>{ch}</LabelText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  block: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', overflow: 'visible' },
});
