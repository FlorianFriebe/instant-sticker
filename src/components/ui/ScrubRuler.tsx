import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { LabelText } from './Text';
import { useCardSwipe } from '../EditorScreen/wide/CardPager';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { haptic } from '../../motion';
import { dragFromVisible } from '../../motion/rubberBand';
import { useTheme } from '../../ThemeContext';
import { Control, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { useControl } from './controlSize';
import { feedbackFor, magnetize, posFromValue, scaleLength, settlePos, stepCount, valueFromPos, type RulerGeometry } from './rulerMath';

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
  /** Called when the scale has settled after a drag, fling or tap. */
  onChangeEnd?: (value: number) => void;
  /** Big value above the ruler, e.g. "10 px" or "24 %". */
  format: (value: number) => string;
  /** Small caption next to the value, e.g. "Dicke". */
  caption?: string;
  /** Named values on the scale ("Aus", "Mittel", "Dick"); the value snaps onto them. */
  stops: RulerStop[];
  /** Double tap jumps here. */
  resetValue?: number;
  /** Extra control at the top right (e.g. the colour button of the text outline). */
  accessory?: React.ReactNode;
  accessibilityLabel: string;
  /**
   * Standard in the editor rows: the scale sits in a grey track of `Control.height`
   * with the value on its right, without caption, stop names or accessory.
   */
  compact?: boolean;
  /** Compact only: name and value stand inside the grey field, which takes the whole row. */
  fieldLabel?: string;
  /** Track dimensions for constrained editor overlays. */
  compactHeight?: number;
  compactValueWidth?: number;
  compactRadius?: number;
  /** Compact only: drawn in place of the value text (e.g. a dot as thick as the pen). */
  valueView?: (value: number) => React.ReactNode;
}

/** Distance between two steps on screen (dp). */
const PITCH = 12;
const RULER_HEIGHT = 30;
const TICK_SMALL = 10;
const TICK_BIG = 18;
const TICK_WIDTH = 2;
const NEEDLE = 4;
/** Needle width for a moment after snapping onto a stop. */
const NEEDLE_SNAP = 6;
const LABEL_WIDTH = 72;
const LABEL_HEIGHT = 16;
/** Every n-th step gets a long tick. */
const BIG_EVERY = 5;
const DOUBLE_TAP_MS = 280;
/** Share of the ruler width that fades out at each end. */
const FADE = 0.22;
/** Compact track: shorter ticks, centred, and room on the right for the value. */
const COMPACT_TICK_SMALL = 8;
const COMPACT_TICK_BIG = 14;
const COMPACT_NEEDLE_INSET = 6;
const COMPACT_VALUE_WIDTH = 52;

/**
 * The control for every numeric value (Rundung, Kontur, Textkontur, Tempo,
 * Pinsel): the value in large type and a scale that slides under a fixed orange
 * needle. Each step ticks lightly; named stops are magnets the value snaps onto
 * firmly (`Motion.snap`, `snap` haptic, needle pulse, label turns orange). A
 * fling coasts and settles on a step. Tap left/right of the needle = one step,
 * double tap = reset. See docs/Design-Regeln.md.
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
  compact = false,
  fieldLabel,
  compactHeight,
  compactValueWidth = COMPACT_VALUE_WIDTH,
  compactRadius = Radii.control,
  valueView,
}: ScrubRulerProps) {
  const { colors } = useTheme();
  const control = useControl();
  const ch = compactHeight ?? control.height;
  const fadeId = `ruler-fade-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [width, setWidth] = useState(0);
  const geometry = useMemo<RulerGeometry>(() => ({ min, max, step, pitch: PITCH }), [min, max, step]);
  const stopValues = useMemo(() => stops.map((s) => s.value), [stops]);
  const stopPositions = useMemo(() => stopValues.map((v) => posFromValue(v, geometry)), [stopValues, geometry]);
  const length = scaleLength(geometry);

  const pos = useSharedValue(posFromValue(value, geometry));
  const startPos = useSharedValue(0);
  const activationX = useSharedValue(0);
  const settleVersion = useSharedValue(0);
  /** True while the user moves the scale (drag, fling, tap); then values flow out. */
  const driving = useSharedValue(false);
  const needleWidth = useSharedValue(NEEDLE);
  const lastEmitted = useRef(value);
  const lastTap = useRef(0);

  const emit = (next: number) => {
    if (next === lastEmitted.current) return;
    lastEmitted.current = next;
    const kind = feedbackFor(next, stopValues, min, max);
    haptic(kind);
    if (kind === 'snap') {
      needleWidth.set(
        withSequence(
          withTiming(NEEDLE_SNAP, { duration: Motion.snapPulseMs }),
          withTiming(NEEDLE, { duration: Motion.snapPulseMs })
        )
      );
    }
    onChange(next);
  };
  const settled = (final: number, version: number) => {
    if (settleVersion.get() !== version) return;
    driving.set(false);
    onChangeEnd?.(final);
  };

  // Values follow the scale while the user drives it.
  useAnimatedReaction(
    () => valueFromPos(pos.get(), geometry),
    (next, prev) => {
      if (driving.get() && prev !== null && next !== prev) scheduleOnRN(emit, next);
    }
  );

  // Outside changes (double tap, other controls) move the scale to the value.
  useEffect(() => {
    lastEmitted.current = value;
    if (driving.get()) return;
    const target = posFromValue(value, geometry);
    if (Math.abs(pos.get() - target) > 0.5) pos.set(withSpring(target, Motion.snap));
  }, [value, geometry, pos, driving]);

  const settleTo = (target: number) => {
    'worklet';
    const final = valueFromPos(target, geometry);
    const version = settleVersion.get() + 1;
    settleVersion.set(version);
    pos.set(
      withSpring(target, Motion.snap, (done) => {
        if (done) scheduleOnRN(settled, final, version);
      })
    );
  };

  const cardSwipe = useCardSwipe();
  const pan = usePanGesture({
    block: cardSwipe,
    activeOffsetX: [-Motion.swipeActivate / 2, Motion.swipeActivate / 2],
    maxPointers: 1,
    onActivate: (e) => {
      'worklet';
      settleVersion.set(settleVersion.get() + 1);
      cancelAnimation(pos);
      driving.set(true);
      startPos.set(pos.get());
      activationX.set(e.translationX);
    },
    onUpdate: (e) => {
      'worklet';
      const delta = -(e.translationX - activationX.get());
      if (delta === 0) { pos.set(startPos.get()); return; }
      const raw = dragFromVisible(startPos.get(), delta, 0, length, Math.max(1, length), Motion.rubberBand);
      pos.set(magnetize(raw, stopPositions, Motion.rulerMagnet));
    },
    onDeactivate: (e) => {
      'worklet';
      const out = pos.get() < 0 || pos.get() > length;
      // Hold on a stop the finger left it on; otherwise coast with the fling.
      if (e.canceled || out || magnetize(pos.get(), stopPositions, Motion.rulerMagnet) !== pos.get() || Math.abs(e.velocityX) < 50) {
        settleTo(settlePos(pos.get(), stopPositions, Motion.rulerMagnet, geometry));
        return;
      }
      const version = settleVersion.get();
      pos.set(
        withDecay(
          { velocity: -e.velocityX, deceleration: Motion.rulerDeceleration, clamp: [0, length] },
          (done) => {
            if (done && settleVersion.get() === version) settleTo(settlePos(pos.get(), stopPositions, Motion.rulerMagnet, geometry));
          }
        )
      );
    },
  });

  const tapAt = (x: number) => {
    const now = Date.now();
    if (resetValue !== undefined && now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      driving.set(true);
      settleTo(posFromValue(resetValue, geometry));
      return;
    }
    lastTap.current = now;
    const dir = x < width / 2 ? -1 : 1;
    driving.set(true);
    settleTo(Math.min(length, Math.max(0, Math.round(pos.get() / PITCH + dir) * PITCH)));
  };
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      scheduleOnRN(tapAt, e.x);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: width / 2 - pos.get() }] }));
  const needleStyle = useAnimatedStyle(() => ({
    width: needleWidth.get(),
    marginLeft: -needleWidth.get() / 2,
  }));

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const nudge = (dir: number) => {
    const next = Math.min(max, Math.max(min, Number((value + dir * step).toFixed(4))));
    emit(next);
    onChangeEnd?.(next);
  };

  const count = stepCount(geometry);
  const stopSet = new Set(stopValues.map((v) => Math.round(posFromValue(v, geometry) / PITCH)));

  const trackHeight = compact ? ch : RULER_HEIGHT + LABEL_HEIGHT;
  const fadeColor = compact ? colors.control : colors.sheet;
  const ruler = (
    <GestureDetector gesture={gesture}>
      <View
        onLayout={onLayout}
        style={compact ? [styles.track, { height: ch, borderRadius: compactRadius, backgroundColor: colors.control }] : styles.ruler}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: format(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        {width > 0 ? (
          <Animated.View pointerEvents="none" style={[styles.scale, { width: length }, scaleStyle]}>
            {Array.from({ length: count + 1 }, (_, k) => {
              const named = stopSet.has(k);
              const big = named || k % BIG_EVERY === 0;
              const h = compact ? (big ? COMPACT_TICK_BIG : COMPACT_TICK_SMALL) : big ? TICK_BIG : TICK_SMALL;
              return (
                <View
                  key={k}
                  style={[
                    styles.tick,
                    compact ? { top: (ch - h) / 2 } : styles.tickBottom,
                    {
                      left: k * PITCH - TICK_WIDTH / 2,
                      height: h,
                      backgroundColor: big ? colors.textSecondary : colors.handle,
                    },
                  ]}
                />
              );
            })}
            {compact
              ? null
              : stops.map((s) => {
                  const on = Math.abs(s.value - value) < 1e-6;
                  return (
                    <LabelText
                      key={s.value}
                      numberOfLines={1}
                      style={[
                        styles.stop,
                        {
                          left: posFromValue(s.value, geometry) - LABEL_WIDTH / 2,
                          color: on ? colors.accent : colors.textSecondary,
                          fontFamily: on ? Fonts.semibold : Fonts.medium,
                        },
                      ]}
                    >
                      {s.label}
                    </LabelText>
                  );
                })}
          </Animated.View>
        ) : null}
        {width > 0 ? (
          <Svg pointerEvents="none" width={width} height={trackHeight} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={`${fadeId}-l`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={fadeColor} stopOpacity={1} />
                <Stop offset="1" stopColor={fadeColor} stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id={`${fadeId}-r`} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={fadeColor} stopOpacity={0} />
                <Stop offset="1" stopColor={fadeColor} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={width * FADE} height={trackHeight} fill={`url(#${fadeId}-l)`} />
            <Rect x={width * (1 - FADE)} y={0} width={width * FADE} height={trackHeight} fill={`url(#${fadeId}-r)`} />
          </Svg>
        ) : null}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.needle,
            compact ? [styles.needleCompact, { height: ch - 2 * COMPACT_NEEDLE_INSET }] : null,
            { backgroundColor: colors.accent },
            needleStyle,
          ]}
        />
      </View>
    </GestureDetector>
  );

  if (compact) {
    return (
      <View style={fieldLabel ? [styles.field, { height: ch, borderRadius: compactRadius, backgroundColor: colors.control }] : styles.compactRow}>
        {fieldLabel ? <LabelText style={[styles.fieldLabel, { color: colors.textPrimary }]}>{fieldLabel}</LabelText> : null}
        {ruler}
        {valueView ? (
          <View style={[styles.compactValueView, { height: ch }]} accessible accessibilityLabel={format(value)}>
            {valueView(value)}
          </View>
        ) : (
          <LabelText style={[
            styles.compactValue,
            compactHeight ? styles.smallCompactValue : null,
            { width: compactValueWidth, color: colors.textPrimary },
          ]}>
            {format(value)}
          </LabelText>
        )}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <LabelText style={[styles.value, { color: colors.textPrimary }]}>
          {format(value)}
          {caption ? <LabelText style={[styles.caption, { color: colors.textSecondary }]}>{`  ${caption}`}</LabelText> : null}
        </LabelText>
        {accessory ? <View style={styles.accessory}>{accessory}</View> : null}
      </View>
      {ruler}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Space.xs },
  head: { alignItems: 'center', justifyContent: 'center', minHeight: 32 },
  value: { fontFamily: Fonts.bold, fontSize: FontSize.display },
  caption: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  accessory: { position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center' },
  ruler: { height: RULER_HEIGHT + LABEL_HEIGHT, marginHorizontal: Space.sm, overflow: 'hidden' },
  scale: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  tick: { position: 'absolute', width: TICK_WIDTH, borderRadius: 1 },
  tickBottom: { bottom: LABEL_HEIGHT },
  compactRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  field: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.md },
  fieldLabel: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
  track: { flex: 1, height: Control.height, borderRadius: Radii.control, overflow: 'hidden' },
  needleCompact: { top: COMPACT_NEEDLE_INSET, height: Control.height - 2 * COMPACT_NEEDLE_INSET },
  compactValueView: { width: COMPACT_VALUE_WIDTH, height: Control.height, alignItems: 'center', justifyContent: 'center' },
  compactValue: { textAlign: 'right', fontFamily: Fonts.bold, fontSize: FontSize.md },
  smallCompactValue: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
  needle: {
    position: 'absolute',
    left: '50%',
    top: 0,
    height: RULER_HEIGHT,
    borderRadius: NEEDLE / 2,
  },
  stop: {
    position: 'absolute',
    top: RULER_HEIGHT + 2,
    width: LABEL_WIDTH,
    textAlign: 'center',
    fontSize: FontSize.xs,
  },
});
