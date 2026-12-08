/**
 * Floating chat preview (tablet): opens from the "Vorschau" button or line and stays open while
 * the settings change; only × or a swipe down closes it.
 */
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { X } from '../../../icons';
import { Motion, Radii, Space } from '../../../theme';
import { useTheme } from '../../../ThemeContext';
import { GlassButton } from '../../ui';
import { ChatPreview } from './ChatPreview';
import type { ChatPreviewState } from './useChatPreview';

/** Swipe at least this far down to close. */
const CLOSE_DRAG = 80;

interface PreviewPopupProps {
  preview: ChatPreviewState;
  onClose: () => void;
  /** Where it floats (absolute position inside the editor). */
  style: object;
}

export function PreviewPopup({ preview, onClose, style }: PreviewPopupProps) {
  const { colors } = useTheme();
  const dy = useSharedValue(0);
  const pan = usePanGesture({
    activeOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onUpdate: (e) => {
      'worklet';
      dy.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > CLOSE_DRAG) scheduleOnRN(onClose);
      dy.set(withSpring(0, Motion.snap));
    },
  });
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: dy.get() }], opacity: 1 - dy.get() / 300 }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, { backgroundColor: colors.sheet }, style, moved]}>
        <ChatPreview preview={preview} />
        <View style={styles.close}>
          <GlassButton
            size={36}
            onPress={onClose}
            accessibilityLabel="Vorschau schließen"
            icon={<X size={16} color={colors.textPrimary} weight="bold" />}
            style={{ backgroundColor: colors.card }}
          />
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', width: 300, padding: Space.sm, borderRadius: Radii.sheet, elevation: 12 },
  close: { position: 'absolute', top: Space.sm, right: Space.sm },
});
