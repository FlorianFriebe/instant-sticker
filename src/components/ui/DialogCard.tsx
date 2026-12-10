/** Centred dialog card over a dimmed screen that grows in and out on the app's glide curve. */
import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { glide, quickGlide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { ContentLayout, Motion, Radii, Space } from '../../theme';

interface DialogCardProps {
  visible: boolean;
  /** System back (and only that: a tap beside the card does nothing). */
  onRequestClose: () => void;
  children: React.ReactNode;
}

/**
 * The one frame of every dialog (ConfirmDialog, DialogHost): the backdrop fades in while the card
 * grows from `Motion.dialogFromScale`; closing runs the same way back, a little quicker.
 */
export function DialogCard({ visible, onRequestClose, children }: DialogCardProps) {
  const { colors } = useTheme();
  const [mounted, setMounted] = useState(visible);
  const shown = useSharedValue(0);
  // Opening mounts the modal right away; closing keeps it until the card has faded out.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      shown.set(glide(1));
      return;
    }
    shown.set(
      quickGlide(0, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(setMounted, false);
      })
    );
  }, [visible, shown]);

  const backdrop = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const card = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ scale: interpolate(shown.get(), [0, 1], [Motion.dialogFromScale, 1]) }],
  }));

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onRequestClose}
    >
      <Animated.View style={[styles.backdrop, { backgroundColor: colors.backdrop }, backdrop]}>
        <Animated.View style={[styles.card, { backgroundColor: colors.card }, card]}>{children}</Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', paddingHorizontal: Space.xl },
  card: {
    // Tablets: no wider than a sheet, centred.
    width: '100%',
    maxWidth: ContentLayout.dialogMaxWidth,
    alignSelf: 'center',
    paddingTop: Space.xl,
    paddingHorizontal: Space.lg + Space.xs,
    paddingBottom: Space.lg + Space.xs,
    borderRadius: Radii.sheet + 2,
    alignItems: 'center',
    gap: Space.md,
  },
});
