/** Draws the nearby image-edge guides during a free-crop drag. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../../ThemeContext';
import { quickGlide } from '../../motion';
import { Colors, Motion, Space } from '../../theme';
import { NO_CROP_GUIDES, type CropGuide, type CropGuides } from './cropMagnetMath';
import type { Box } from './cropMath';

const AnimatedLine = Animated.createAnimatedComponent(Line);
const PULSE_STROKE = 2.2;
const BASE_STROKE = 1;
const APPROACH_OPACITY = 0.5;

function sameGuide(a: CropGuide | null, b: CropGuide | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.position === b.position && a.snapped === b.snapped;
}

function sameGuides(a: CropGuides, b: CropGuides): boolean {
  return sameGuide(a.x, b.x) && sameGuide(a.y, b.y);
}

export function CropEdgeGuides({ guides, box }: { guides: CropGuides; box: Box }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const [shownGuides, setShownGuides] = useState<CropGuides>(guides);
  const hasLive = Boolean(guides.x || guides.y);

  if (hasLive) {
    if (!sameGuides(guides, shownGuides)) setShownGuides(guides);
  } else if (reduceMotion && (shownGuides.x || shownGuides.y)) {
    setShownGuides(NO_CROP_GUIDES);
  }

  const prevRef = useRef<CropGuides>(NO_CROP_GUIDES);
  const activeRef = useRef(hasLive);
  const fadeOpacity = useSharedValue(hasLive ? 1 : 0);
  const xStroke = useSharedValue(BASE_STROKE);
  const xOpacity = useSharedValue(APPROACH_OPACITY);
  const yStroke = useSharedValue(BASE_STROKE);
  const yOpacity = useSharedValue(APPROACH_OPACITY);

  const clearGuides = useCallback(() => {
    if (!activeRef.current) setShownGuides(NO_CROP_GUIDES);
  }, []);

  useEffect(() => {
    activeRef.current = hasLive;
    const prev = prevRef.current;

    if (hasLive) {
      cancelAnimation(fadeOpacity);
      fadeOpacity.set(1);

      const syncAxis = (
        next: CropGuide | null,
        old: CropGuide | null,
        stroke: typeof xStroke,
        opacity: typeof xOpacity
      ) => {
        const latched = Boolean(next?.snapped && (!old?.snapped || next.position !== old.position));
        if (!next) {
          cancelAnimation(stroke);
          cancelAnimation(opacity);
          stroke.set(BASE_STROKE);
          opacity.set(APPROACH_OPACITY);
        } else if (reduceMotion) {
          cancelAnimation(stroke);
          cancelAnimation(opacity);
          stroke.set(BASE_STROKE);
          opacity.set(next.snapped ? 1 : APPROACH_OPACITY);
        } else if (latched) {
          cancelAnimation(stroke);
          cancelAnimation(opacity);
          stroke.set(PULSE_STROKE);
          stroke.set(withTiming(BASE_STROKE, { duration: Motion.snapGuidePulseMs }));
          opacity.set(APPROACH_OPACITY);
          opacity.set(withTiming(1, { duration: Motion.snapGuidePulseMs }));
        } else if (!next.snapped) {
          cancelAnimation(stroke);
          cancelAnimation(opacity);
          stroke.set(BASE_STROKE);
          opacity.set(APPROACH_OPACITY);
        }
      };

      syncAxis(guides.x, prev.x, xStroke, xOpacity);
      syncAxis(guides.y, prev.y, yStroke, yOpacity);
      prevRef.current = guides;
      return;
    }

    const hadGuides = Boolean(prev.x || prev.y);
    prevRef.current = NO_CROP_GUIDES;
    if (!hadGuides) return;

    if (reduceMotion) {
      cancelAnimation(fadeOpacity);
      cancelAnimation(xStroke);
      cancelAnimation(xOpacity);
      cancelAnimation(yStroke);
      cancelAnimation(yOpacity);
      fadeOpacity.set(0);
      xStroke.set(BASE_STROKE);
      yStroke.set(BASE_STROKE);
      return;
    }

    cancelAnimation(fadeOpacity);
    fadeOpacity.set(
      quickGlide(0, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(clearGuides);
      })
    );
  }, [hasLive, guides, reduceMotion, fadeOpacity, xStroke, xOpacity, yStroke, yOpacity, clearGuides]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: fadeOpacity.get() }));
  const xProps = useAnimatedProps(() => ({ strokeWidth: xStroke.get(), opacity: xOpacity.get() }));
  const yProps = useAnimatedProps(() => ({ strokeWidth: yStroke.get(), opacity: yOpacity.get() }));

  const { x, y } = shownGuides;
  if (!x && !y) return null;

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, overlayStyle]}>
      <Svg width="100%" height="100%">
        {x ? (
          <AnimatedLine
            x1={box.left + x.position * box.width}
            x2={box.left + x.position * box.width}
            y1={box.top}
            y2={box.top + box.height}
            stroke={x.snapped ? colors.selection : Colors.white}
            strokeDasharray={[Space.xs, Space.xs]}
            animatedProps={xProps}
          />
        ) : null}
        {y ? (
          <AnimatedLine
            x1={box.left}
            x2={box.left + box.width}
            y1={box.top + y.position * box.height}
            y2={box.top + y.position * box.height}
            stroke={y.snapped ? colors.selection : Colors.white}
            strokeDasharray={[Space.xs, Space.xs]}
            animatedProps={yProps}
          />
        ) : null}
      </Svg>
    </Animated.View>
  );
}
