/**
 * Pill on the canvas with one action: "Gelöscht · Rückgängig" after a layer was deleted (#308),
 * "Ecken gefüllt · Rückgängig" and "2 helle Ecken gefunden · Füllen" (#316).
 */
import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { noticeMs } from '../../../app/noticeTime';
import { Text } from '../../ui/Text';
import { ArrowCounterClockwise } from '../../../icons';
import { popIn, PressableScale, shrinkOut } from '../../../motion';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';
import { useTheme } from '../../../ThemeContext';

interface RemovedChipProps {
  onUndo: () => void;
  /** Text before the action (default "Gelöscht"). */
  label?: string;
  /** The action (default "Rückgängig" with its arrow). */
  action?: string;
  /** Top of the picture instead of bottom right. */
  top?: boolean;
  /** Countdown duration in ms (defaults to the long notice time when `!action`, 0 when `action` is set). */
  durationMs?: number;
}

/** Tapping it puts the layer back at its place in the order; it goes away on its own after a few seconds. */
export function RemovedChip({ onUndo, label = 'Gelöscht', action, top = false, durationMs }: RemovedChipProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const effectiveDuration = durationMs ?? (action ? 0 : noticeMs('long'));
  const progress = useSharedValue(1);
  const started = useRef<{ label: string; duration: number; reduceMotion: boolean } | null>(null);

  useEffect(() => {
    const prev = started.current;
    const rm = Boolean(reduceMotion);
    if (prev && prev.label === label && prev.duration === effectiveDuration && prev.reduceMotion === rm) {
      return;
    }
    started.current = { label, duration: effectiveDuration, reduceMotion: rm };
    cancelAnimation(progress);
    if (rm || effectiveDuration <= 0) {
      progress.set(1);
      return;
    }
    progress.set(1);
    progress.set(withTiming(0, { duration: effectiveDuration, easing: Easing.linear }));
  }, [label, effectiveDuration, reduceMotion, progress]);

  const trackStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress.get() }],
  }));

  return (
    <Animated.View
      entering={reduceMotion ? undefined : popIn}
      exiting={reduceMotion ? undefined : shrinkOut}
      style={[styles.anchor, top ? styles.top : styles.bottom]}
    >
      <PressableScale
        onPress={onUndo}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${action ?? 'Rückgängig'}`}
        accessibilityLiveRegion="polite"
        style={styles.chip}
      >
        <Text style={styles.muted}>{label} ·</Text>
        {action ? null : <ArrowCounterClockwise size={14} color={Colors.white} weight="bold" />}
        <Text style={styles.text}>{action ?? 'Rückgängig'}</Text>
        {effectiveDuration > 0 && !reduceMotion ? (
          <Animated.View
            testID="removed-chip-progress"
            pointerEvents="none"
            style={[styles.track, { backgroundColor: colors.accentOnMedia }, trackStyle]}
          />
        ) : null}
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
    overflow: 'hidden',
  },
  bottom: { right: Space.md, bottom: Space.md },
  top: { top: Space.md, alignSelf: 'center' },
  muted: { fontFamily: Fonts.medium, fontSize: FontSize.sm, color: Colors.white, opacity: 0.75 },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: Radii.hair,
    transformOrigin: 'left',
  },
});
