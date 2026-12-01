import React, { useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../ThemeContext';
import { clamp01 } from './colorMath';

interface GradientSliderProps {
  /** 0–1 position of the thumb. */
  value: number;
  /** Gradient stops from left to right, as colours. */
  stops: string[];
  /** Fill of the thumb (the colour at the current position). */
  thumbColor: string;
  onChange: (value: number) => void;
  onChangeEnd?: () => void;
  accessibilityLabel: string;
  id: string;
}

const HEIGHT = 28;
const THUMB = 30;

/** Colour track with a round thumb, used by the custom colour picker. */
export function GradientSlider({
  value,
  stops,
  thumbColor,
  onChange,
  onChangeEnd,
  accessibilityLabel,
  id,
}: GradientSliderProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const usable = Math.max(1, width - THUMB);
  const toValue = (x: number) => clamp01((x - THUMB / 2) / Math.max(1, widthRef.current - THUMB));

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={onLayout}
      style={styles.root}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => onChange(toValue(e.nativeEvent.locationX))}
      onResponderMove={(e) => onChange(toValue(e.nativeEvent.locationX))}
      onResponderRelease={() => onChangeEnd?.()}
    >
      {width > 0 ? (
        <Svg width={width} height={HEIGHT} pointerEvents="none">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              {stops.map((c, i) => (
                <Stop key={`${c}-${i}`} offset={stops.length > 1 ? i / (stops.length - 1) : 0} stopColor={c} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={HEIGHT} rx={HEIGHT / 2} fill={`url(#${id})`} />
        </Svg>
      ) : null}
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          { left: clamp01(value) * usable, backgroundColor: thumbColor, borderColor: colors.sheet },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { height: THUMB + 4, justifyContent: 'center' },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 3,
  },
});
