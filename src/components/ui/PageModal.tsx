/** Full-screen page in its own window (settings, trash, …) that glides in from the right and back out. */
import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { glide, quickGlide } from '../../motion';

interface PageModalProps {
  visible: boolean;
  /** System back. */
  onRequestClose?: () => void;
  children: React.ReactNode;
}

/**
 * The one way a full page opens over the app: it glides in from the right on the app's curve and
 * leaves the same way, a little quicker (Android's own Modal slide moves up from the bottom and
 * ignores the app's curve). The page draws its own background.
 */
export function PageModal({ visible, onRequestClose, children }: PageModalProps) {
  const { width } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const shown = useSharedValue(0);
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

  const page = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - shown.get()) * width }] }));

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onRequestClose}
    >
      <Animated.View style={[styles.fill, page]}>{children}</Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
