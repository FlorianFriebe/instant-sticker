import React, { useId, useRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { crossesDetent, fractionFromValue, valueFromPosition } from './sliderMath';

export interface RulerStop {
  value: number;
  label: string;
}

interface ScrubRulerProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Called when the finger lifts. */
  onChangeEnd?: (value: number) => void;
  /** Big value above the ruler, e.g. "10 px" or "24 %". */
  format: (value: number) => string;
  /** Small caption next to the value, e.g. "Dicke". */
  caption?: string;
  /** Named values under the ruler ("Aus", "Mittel", "Dick"); the ruler ticks on them. */
  stops: RulerStop[];
  /** Double tap jumps here. */
  resetValue?: number;
  /** Extra control at the top right (e.g. the colour button of the text outline). */
  accessory?: React.ReactNode;
  accessibilityLabel: string;
}

const TICKS = 41;
const RULER_HEIGHT = 30;
const TICK_SMALL = 10;
const TICK_BIG = 18;
const INDICATOR_WIDTH = 4;
const DOUBLE_TAP_MS = 280;
/** Share of the ruler width that fades out at each end. */
const FADE = 0.18;
/** Marker after the stop nearest to the value. */
const NEAREST_MARK = ' ▲';

/**
 * The editor's control for every numeric value (Rundung, Kontur, text outline):
 * the value in large type, a tick ruler with an orange marker (its ends fade
 * into the sheet) and named stops below; the stop nearest to the value carries
 * a ▲. Tap or drag anywhere on the ruler; it ticks on the stops and at both ends.
 */
export function ScrubRuler({
  value,
  min,
  max,
  step,
  onChange,
  onChangeEnd,
  format,
  caption,
  stops,
  resetValue,
  accessory,
  accessibilityLabel,
}: ScrubRulerProps) {
  const { colors } = useTheme();
  const fadeId = `ruler-fade-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const lastValue = useRef(value);
  const lastTap = useRef(0);
  const detents = [min, max, ...stops.map((s) => s.value)];

  const emit = (next: number) => {
    if (next === lastValue.current) return;
    if (crossesDetent(lastValue.current, next, detents)) haptic('tick');
    lastValue.current = next;
    onChange(next);
  };
  const toValue = (x: number) => valueFromPosition(x, widthRef.current, min, max, step);

  const grant = (x: number) => {
    lastValue.current = value;
    const now = Date.now();
    if (resetValue !== undefined && now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      emit(resetValue);
      return;
    }
    lastTap.current = now;
    emit(toValue(x));
  };
  const release = () => onChangeEnd?.(lastValue.current);

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = e.nativeEvent.layout.width;
    setWidth(e.nativeEvent.layout.width);
  };
  const at = (v: number) => fractionFromValue(v, min, max) * width;
  const nearest = stops.reduce<RulerStop | null>(
    (best, s) => (best === null || Math.abs(s.value - value) < Math.abs(best.value - value) ? s : best),
    null
  );

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Text style={[styles.value, { color: colors.textPrimary }]}>
          {format(value)}
          {caption ? <Text style={[styles.caption, { color: colors.textSecondary }]}>{`  ${caption}`}</Text> : null}
        </Text>
        {accessory ? <View style={styles.accessory}>{accessory}</View> : null}
      </View>
      <View
        onLayout={onLayout}
        style={styles.ruler}
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: format(value) }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => grant(e.nativeEvent.locationX)}
        onResponderMove={(e) => emit(toValue(e.nativeEvent.locationX))}
        onResponderRelease={release}
        onResponderTerminate={release}
      >
        {width > 0
          ? Array.from({ length: TICKS }, (_, k) => {
              const big = k % 5 === 0;
              return (
                <View
                  key={k}
                  pointerEvents="none"
                  style={[
                    styles.tick,
                    {
                      left: (k / (TICKS - 1)) * width - 1,
                      height: big ? TICK_BIG : TICK_SMALL,
                      backgroundColor: big ? colors.textSecondary : colors.handle,
                    },
                  ]}
                />
              );
            })
          : null}
        {width > 0 ? (
          <Svg pointerEvents="none" width={width} height={RULER_HEIGHT} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={`${fadeId}-l`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={colors.sheet} stopOpacity={1} />
                <Stop offset="1" stopColor={colors.sheet} stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id={`${fadeId}-r`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={colors.sheet} stopOpacity={0} />
                <Stop offset="1" stopColor={colors.sheet} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={width * FADE} height={RULER_HEIGHT} fill={`url(#${fadeId}-l)`} />
            <Rect x={width * (1 - FADE)} y={0} width={width * FADE} height={RULER_HEIGHT} fill={`url(#${fadeId}-r)`} />
          </Svg>
        ) : null}
        <View
          pointerEvents="none"
          style={[styles.indicator, { left: at(value) - INDICATOR_WIDTH / 2, backgroundColor: colors.accent }]}
        />
      </View>
      <View style={styles.stops}>
        {width > 0
          ? stops.map((s) => {
              const on = s === nearest && Math.abs(s.value - value) < step / 2 + 1e-6;
              const frac = fractionFromValue(s.value, min, max);
              return (
                <Text
                  key={s.value}
                  numberOfLines={1}
                  style={[
                    styles.stop,
                    frac <= 0 ? styles.stopStart : frac >= 1 ? styles.stopEnd : { left: at(s.value) - STOP_WIDTH / 2 },
                    { color: on ? colors.textPrimary : colors.textSecondary, fontFamily: on ? Fonts.semibold : Fonts.medium },
                  ]}
                >
                  {s === nearest ? `${s.label}${NEAREST_MARK}` : s.label}
                </Text>
              );
            })
          : null}
      </View>
    </View>
  );
}

const STOP_WIDTH = 72;

const styles = StyleSheet.create({
  root: { gap: Space.xs },
  head: { alignItems: 'center', justifyContent: 'center', minHeight: 32 },
  value: { fontFamily: Fonts.bold, fontSize: FontSize.display },
  caption: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  accessory: { position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center' },
  ruler: { height: RULER_HEIGHT, marginHorizontal: Space.sm },
  tick: { position: 'absolute', bottom: 0, width: 2, borderRadius: 1 },
  indicator: { position: 'absolute', bottom: 0, width: INDICATOR_WIDTH, height: RULER_HEIGHT, borderRadius: 2 },
  stops: { height: 16, marginHorizontal: Space.sm },
  stop: { position: 'absolute', top: 0, width: STOP_WIDTH, textAlign: 'center', fontSize: FontSize.xs },
  stopStart: { left: -Space.sm, textAlign: 'left' },
  stopEnd: { right: -Space.sm, textAlign: 'right' },
});
