/** "Sticker gelöscht · Rückgängig" inside the bottom bar, which morphs into it for a moment (#425). */
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ArrowUUpLeft } from '../../icons';
import { PressableScale, quickGlide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { type BottomBarOverlay, NAV_ITEM_HEIGHT } from '../navMetrics';
import { Text } from '../ui/Text';

/** Capsule width that fits "Sticker gelöscht" and the button; more stickers need a little more. */
const BAR_WIDTH = 320;
/** A swipe this far (or a quick flick) brings the tabs back. */
const DISMISS_DISTANCE = 48;

interface UndoNoticeProps {
  message: string;
  onUndo: () => void;
  /** Swiped sideways or down: the delete stands and the tabs come back at once. */
  onDismiss: () => void;
}

export function UndoNotice({ message, onUndo, onDismiss }: UndoNoticeProps) {
  const { colors } = useTheme();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const swipe = usePanGesture({
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    activeOffsetY: Motion.swipeActivate,
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX);
      y.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      const far = Math.abs(e.translationX) > DISMISS_DISTANCE || e.translationY > DISMISS_DISTANCE / 2;
      const quick = Math.abs(e.velocityX) > Motion.swipeCommitVelocity || e.velocityY > Motion.swipeCommitVelocity;
      if (!e.canceled && (far || quick)) scheduleOnRN(onDismiss);
      else {
        x.set(quickGlide(0));
        y.set(quickGlide(0));
      }
    },
  });
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }] }));

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View style={[styles.row, follow]} accessibilityLiveRegion="polite">
        <View style={styles.text}>
          <Text style={[styles.message, { color: colors.navText }]} numberOfLines={1}>
            {message}
          </Text>
        </View>
        <PressableScale
          onPress={onUndo}
          accessibilityRole="button"
          style={[styles.action, { backgroundColor: colors.accent }]}
        >
          <ArrowUUpLeft size={18} color={colors.accentOn} weight="bold" />
          <Text style={[styles.label, { color: colors.accentOn }]}>Rückgängig</Text>
        </PressableScale>
      </Animated.View>
    </GestureDetector>
  );
}

/** The notice as content of the bottom bar. */
export function undoOverlay(key: string, notice: UndoNoticeProps): BottomBarOverlay {
  return { key, desiredWidth: BAR_WIDTH, content: <UndoNotice key={key} {...notice} /> };
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Space.sm, height: NAV_ITEM_HEIGHT },
  text: { flex: 1, minWidth: 0, paddingLeft: Space.lg },
  message: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  action: {
    height: NAV_ITEM_HEIGHT,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
});
