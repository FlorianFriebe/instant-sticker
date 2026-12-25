/** Square with the finished sticker that tilts under the finger and catches the light. */
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { quickGlide } from '../../motion';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { StickerFrames } from './StickerFrames';
import { previewProgressText, useExportProgress } from './useExportProgress';

/** Line under the spinner; mounted only while the preview renders, so it starts empty each time. */
function PreviewProgressText({ style }: { style: StyleProp<TextStyle> }) {
  const progress = useExportProgress();
  return <Text style={style}>{previewProgressText(progress)}</Text>;
}

function clamp(value: number, min: number, max: number) {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

interface StickerStageProps {
  frames: string[];
  /** From useFrameLoop. */
  activeFrameIdx: number;
  loading: boolean;
  isAnimated: boolean;
  /** Side of the square (dp). */
  size: number;
  /** Side of the sticker as a share of the square. */
  stickerRatio: number;
  backgroundColor: string;
  /** 0 where the sticker fills the square, so its own corners stay whole. */
  radius?: number;
}

/** Width and diagonal length ratio of the gloss sheen relative to the square stage. */
const GLINT_WIDTH_RATIO = 0.28;
const GLINT_HEIGHT_RATIO = 1.8;
const GLINT_TRAVEL_RATIO = 0.75;
const PAN_ACTIVE_OFFSET = 6;

export const StickerStage: React.FC<StickerStageProps> = ({
  frames,
  activeFrameIdx,
  loading,
  isAnimated,
  size: stage,
  stickerRatio,
  backgroundColor,
  radius = Radii.card,
}) => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();

  const stageSize = useSharedValue(stage);
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const glintProgress = useSharedValue(0);
  const glintOpacity = useSharedValue(0);
  const panActive = useSharedValue(false);

  const gestureEnabled = !reduceMotion && !loading && frames.length > 0 && stage > 0;
  const prevEnabledRef = useRef(gestureEnabled);

  useEffect(() => {
    stageSize.set(stage);
  }, [stage, stageSize]);

  useEffect(() => {
    const wasEnabled = prevEnabledRef.current;
    prevEnabledRef.current = gestureEnabled;
    if (reduceMotion) {
      panActive.set(false);
      cancelAnimation(tiltX);
      cancelAnimation(tiltY);
      cancelAnimation(glintProgress);
      cancelAnimation(glintOpacity);
      tiltX.set(0);
      tiltY.set(0);
      glintProgress.set(0);
      glintOpacity.set(0);
      return;
    }
    if (wasEnabled && !gestureEnabled) {
      panActive.set(false);
      cancelAnimation(tiltX);
      cancelAnimation(tiltY);
      cancelAnimation(glintOpacity);
      tiltX.set(withSpring(0, Motion.previewTiltSettle));
      tiltY.set(withSpring(0, Motion.previewTiltSettle));
      glintOpacity.set(quickGlide(0));
    }
  }, [gestureEnabled, reduceMotion, panActive, tiltX, tiltY, glintProgress, glintOpacity]);

  const settleTilt = () => {
    'worklet';
    panActive.set(false);
    cancelAnimation(tiltX);
    cancelAnimation(tiltY);
    cancelAnimation(glintOpacity);
    if (reduceMotion) {
      tiltX.set(0);
      tiltY.set(0);
      glintOpacity.set(0);
      return;
    }
    tiltX.set(withSpring(0, Motion.previewTiltSettle));
    tiltY.set(withSpring(0, Motion.previewTiltSettle));
    glintOpacity.set(quickGlide(0));
  };

  const pan = usePanGesture({
    enabled: gestureEnabled,
    activeOffsetX: [-PAN_ACTIVE_OFFSET, PAN_ACTIVE_OFFSET],
    activeOffsetY: [-PAN_ACTIVE_OFFSET, PAN_ACTIVE_OFFSET],
    onActivate: () => {
      'worklet';
      if (reduceMotion) return;
      panActive.set(true);
      cancelAnimation(tiltX);
      cancelAnimation(tiltY);
      cancelAnimation(glintProgress);
      cancelAnimation(glintOpacity);
      glintOpacity.set(quickGlide(1));
    },
    onUpdate: (e) => {
      'worklet';
      if (reduceMotion) return;
      const size = stageSize.get();
      if (size <= 0) return;
      panActive.set(true);
      const half = size / 2;
      const maxDeg = Motion.previewTiltMaxDeg;
      tiltY.set(clamp((e.translationX / half) * maxDeg, -maxDeg, maxDeg));
      tiltX.set(clamp(-(e.translationY / half) * maxDeg, -maxDeg, maxDeg));
      glintProgress.set(clamp((e.translationX + e.translationY) / size, -1, 1));
    },
    onDeactivate: () => {
      'worklet';
      settleTilt();
    },
    onFinalize: () => {
      'worklet';
      if (panActive.get()) {
        settleTilt();
      }
    },
  });

  const stageStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: Motion.previewPerspective },
      { rotateX: `${reduceMotion ? 0 : tiltX.get()}deg` },
      { rotateY: `${reduceMotion ? 0 : tiltY.get()}deg` },
    ],
  }));

  const glintStyle = useAnimatedStyle(() => {
    const size = stageSize.get();
    return {
      opacity: reduceMotion ? 0 : glintOpacity.get(),
      transform: [
        { translateX: glintProgress.get() * size * GLINT_TRAVEL_RATIO },
        { rotate: '-35deg' },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        testID="preview-stage"
        style={[styles.stage, { width: stage, height: stage, backgroundColor, borderRadius: radius }, stageStyle]}
      >
        {loading || frames.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={colors.accent} size="large" />
            {isAnimated && <PreviewProgressText style={[styles.loadingText, { color: colors.textSecondary }]} />}
          </View>
        ) : (
          <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={Math.round(stage * stickerRatio)} />
        )}
        {!reduceMotion && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glintWrap]}>
            <Animated.View
              testID="preview-glint"
              style={[
                {
                  width: Math.round(stage * GLINT_WIDTH_RATIO),
                  height: Math.round(stage * GLINT_HEIGHT_RATIO),
                  backgroundColor: colors.glint,
                },
                glintStyle,
              ]}
            />
          </View>
        )}
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glintWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: {
    alignItems: 'center',
    gap: Space.sm + 2,
  },
  loadingText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.sm,
    textAlign: 'center',
    paddingHorizontal: Space.md,
  },
});
