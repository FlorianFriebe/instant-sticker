import React, { useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Radii } from '../../theme';
import { fractionFromValue, valueFromPosition } from './sliderMath';

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Called when the finger lifts, e.g. to re-render a preview once. */
  onChangeEnd?: (value: number) => void;
  /** Double tap jumps to this value (tempo: 1×). */
  resetValue?: number;
  /** Values to mark with a small tick under the track. */
  ticks?: number[];
  accessibilityLabel: string;
}

const THUMB = 28;
const DOUBLE_TAP_MS = 280;

/** Continuous slider with an orange fill and a white thumb. */
export function Slider({
  value,
  min,
  max,
  step = 0,
  onChange,
  onChangeEnd,
  resetValue,
  ticks = [],
  accessibilityLabel,
}: SliderProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const lastTap = useRef(0);

  const toValue = (x: number) =>
    valueFromPosition(x - THUMB / 2, widthRef.current - THUMB, min, max, step);
  const grant = (x: number) => {
    const now = Date.now();
    if (resetValue !== undefined && now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      onChange(resetValue);
      onChangeEnd?.(resetValue);
      return;
    }
    lastTap.current = now;
    onChange(toValue(x));
  };
  const move = (x: number) => onChange(toValue(x));
  const release = () => onChangeEnd?.(value);

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };
  const usable = Math.max(0, width - THUMB);
  const left = fractionFromValue(value, min, max) * usable;

  return (
    <View
      onLayout={onLayout}
      style={styles.root}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => grant(e.nativeEvent.locationX)}
      onResponderMove={(e) => move(e.nativeEvent.locationX)}
      onResponderRelease={release}
    >
      <View pointerEvents="none" style={[styles.track, { backgroundColor: colors.segment }]}>
        <View style={[styles.fill, { width: left + THUMB / 2, backgroundColor: colors.accent }]} />
      </View>
      {ticks.map((t) => (
        <View
          key={t}
          pointerEvents="none"
          style={[
            styles.tick,
            { left: THUMB / 2 + fractionFromValue(t, min, max) * usable - 1, backgroundColor: colors.handle },
          ]}
        />
      ))}
      <View
        pointerEvents="none"
        style={[styles.thumb, { left, borderColor: colors.accent, backgroundColor: colors.sheet }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: 44, justifyContent: 'center' },
  track: { height: 6, borderRadius: Radii.pill, marginHorizontal: THUMB / 2, overflow: 'hidden' },
  fill: { height: 6, marginLeft: -THUMB / 2 },
  tick: { position: 'absolute', bottom: 2, width: 2, height: 6, borderRadius: 1 },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 3,
  },
});
