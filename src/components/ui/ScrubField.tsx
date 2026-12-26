/** A precise editor value that can be scrubbed, typed, or changed through accessibility actions. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, useCompetingGestures, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDecay, withSpring } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic, rubberBand } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, ScrubFieldLayout, Space } from '../../theme';
import { useControl } from './controlSize';
import { LabelText, Text, TextInput } from './Text';
import { feedbackFor, magnetize, parseRulerInput, posFromValue, scaleLength, settlePos, valueFromPos } from './rulerMath';

interface ScrubFieldProps {
  prefix: ReactNode;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  stops: readonly { value: number }[];
  resetValue?: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
  onBegin?: () => void;
  onEnd?: () => void;
  disabled?: boolean;
}

const layout = ScrubFieldLayout;
const majorEvery = 5;
const trackRepeat = majorEvery * layout.tickPitch;
const ticks = Array.from({ length: 1 + Math.ceil(layout.scaleWidth / layout.tickPitch) + majorEvery * 2 }, (_, i) => i);

export function ScrubField({
  prefix, label, value, min, max, step, stops, resetValue, format, onChange, onBegin, onEnd, disabled = false,
}: ScrubFieldProps) {
  const { colors } = useTheme();
  const { height } = useControl();
  const gradient = `field-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const g = { min, max, step, pitch: layout.tickPitch };
  const named = stops.map((stop) => stop.value);
  const magnets = named.map((v) => posFromValue(v, g));
  const length = scaleLength(g);
  const pos = useSharedValue(posFromValue(value, g));
  const origin = useSharedValue(0);
  const driving = useSharedValue(false);
  const [draft, setDraft] = useState<string | null>(null);
  const typed = useRef<string | null>(null);
  const emitted = useRef(value);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  }, [onEnd]);
  useEffect(() => () => end.current?.(), []);

  useEffect(() => {
    emitted.current = value;
    if (!driving.get()) pos.set(posFromValue(value, { min, max, step, pitch: layout.tickPitch }));
  }, [driving, max, min, pos, step, value]);

  const emit = (next: number) => {
    if (emitted.current === next) return;
    emitted.current = next;
    haptic(feedbackFor(next, named, min, max));
    onChange(next);
  };
  useAnimatedReaction(
    () => valueFromPos(pos.get(), g),
    (next, prev) => {
      if (driving.get() && prev !== null && next !== prev) scheduleOnRN(emit, next);
    },
  );

  const settle = () => {
    'worklet';
    const target = settlePos(pos.get(), magnets, Motion.rulerMagnet, g);
    pos.set(withSpring(target, Motion.snap, (finished) => {
      if (!finished) return;
      scheduleOnRN(emit, valueFromPos(target, g));
      driving.set(false);
      if (onEnd) scheduleOnRN(onEnd);
    }));
  };

  const pan = usePanGesture({
    enabled: !disabled && draft === null,
    activeOffsetX: [-Motion.swipeActivate / 2, Motion.swipeActivate / 2],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: () => {
      cancelAnimation(pos);
      origin.set(pos.get());
      driving.set(true);
      if (onBegin) scheduleOnRN(onBegin);
    },
    onUpdate: ({ translationX }) => {
      const next = rubberBand(origin.get() - translationX, 0, length, Math.max(1, length), Motion.rubberBand);
      pos.set(magnetize(next, magnets, Motion.rulerMagnet));
    },
    onDeactivate: ({ canceled, velocityX }) => {
      const current = pos.get();
      if (canceled || current < 0 || current > length || Math.abs(velocityX) < 50 || magnets.includes(current)) {
        settle();
        return;
      }
      pos.set(withDecay({ velocity: -velocityX, deceleration: Motion.rulerDeceleration, clamp: [0, length] }, (finished) => {
        if (finished) settle();
      }));
    },
  });
  const startTyping = () => {
    typed.current = String(value).replace('.', ',');
    setDraft(typed.current);
  };
  const finishTyping = () => {
    if (typed.current === null) return;
    const next = parseRulerInput(typed.current, min, max);
    typed.current = null;
    setDraft(null);
    if (next !== undefined) emit(next);
  };
  const reset = () => {
    if (resetValue !== undefined) emit(Math.max(min, Math.min(max, resetValue)));
  };
  const doubleTap = useTapGesture({
    enabled: !disabled && draft === null && resetValue !== undefined,
    numberOfTaps: 2,
    onActivate: () => scheduleOnRN(reset),
  });
  const tap = useTapGesture({
    enabled: !disabled && draft === null,
    onActivate: () => scheduleOnRN(startTyping),
  });
  const tapGesture = useExclusiveGestures(doubleTap, tap);
  const gesture = useCompetingGestures(pan, tapGesture);
  const sliding = useAnimatedStyle(() => ({ transform: [{ translateX: -(pos.get() % trackRepeat) - trackRepeat }] }));
  const active = useAnimatedStyle(() => ({ opacity: driving.get() ? 1 : 0 }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={[styles.field, { height, backgroundColor: colors.control, opacity: disabled ? 0.5 : 1 }]}>
        <Animated.View pointerEvents="none" style={[styles.selected, active, { borderColor: colors.selection, backgroundColor: colors.card }]} />
        <View pointerEvents="none" style={styles.prefix}>
          {typeof prefix === 'string' ? <Text style={[styles.prefixText, { color: colors.textSecondary }]}>{prefix}</Text> : prefix}
        </View>
        {draft !== null ? (
          <TextInput autoFocus selectTextOnFocus keyboardType="decimal-pad" returnKeyType="done"
            accessibilityLabel={label} value={draft}
            onChangeText={(text) => { typed.current = text; setDraft(text); }}
            onBlur={finishTyping} onSubmitEditing={finishTyping}
            style={[styles.input, { color: colors.textPrimary }]} />
        ) : (
          <Pressable
            style={styles.readout} accessibilityRole="adjustable" accessibilityLabel={label}
            accessibilityState={{ disabled }} accessibilityValue={{ text: format(value), min, max, now: value }}
            accessibilityActions={[{ name: 'activate', label: 'Wert eingeben' }, { name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={({ nativeEvent: { actionName } }) => {
              if (disabled) return;
              if (actionName === 'activate') startTyping();
              else emit(Math.max(min, Math.min(max, value + (actionName === 'increment' ? step : -step))));
            }}
          >
            <LabelText style={[styles.value, { color: colors.textPrimary }]}>{format(value)}</LabelText>
            <View pointerEvents="none" style={styles.track}>
              <Animated.View style={[styles.ticks, sliding]}>
                {ticks.map((tick) => (
                  <View key={tick} style={[styles.tick, {
                    height: tick % majorEvery === 0 ? layout.tickLarge : layout.tickSmall,
                    backgroundColor: tick % majorEvery === 0 ? colors.textSecondary : colors.handle,
                  }]} />
                ))}
              </Animated.View>
              <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
                <Defs><LinearGradient id={gradient} x1="0%" y1="0%" x2="100%" y2="0%">
                  <Stop offset="0" stopColor={colors.control} />
                  <Stop offset="0.3" stopColor={colors.control} stopOpacity={0} />
                  <Stop offset="0.7" stopColor={colors.control} stopOpacity={0} />
                  <Stop offset="1" stopColor={colors.control} />
                </LinearGradient></Defs>
                <Rect width="100%" height="100%" fill={`url(#${gradient})`} />
              </Svg>
              <Animated.View style={[styles.needle, active, { backgroundColor: colors.selection }]} />
            </View>
          </Pressable>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: Radii.control, paddingHorizontal: Space.sm, gap: Space.xs },
  selected: { ...StyleSheet.absoluteFill, borderRadius: Radii.control, borderWidth: 2 },
  prefix: { width: layout.prefixWidth, alignItems: 'center' },
  prefixText: { fontSize: FontSize.sm, fontFamily: Fonts.semibold },
  readout: { flex: 1, minWidth: 0, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  value: { fontFamily: Fonts.semibold, fontSize: FontSize.body, fontVariant: ['tabular-nums'] },
  input: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.body, padding: 0 },
  track: { flex: 1, maxWidth: layout.scaleWidth, height: layout.needleHeight, overflow: 'hidden', justifyContent: 'center' },
  ticks: { flexDirection: 'row', alignItems: 'center', gap: layout.tickPitch - layout.tickWidth },
  tick: { width: layout.tickWidth, flexShrink: 0, borderRadius: Radii.hair },
  needle: { position: 'absolute', width: layout.needleWidth, height: layout.needleHeight, left: '50%', borderRadius: Radii.hair },
});
