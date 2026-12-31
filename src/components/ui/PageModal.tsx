/** Full-screen page in its own window (settings, trash, …) that glides in from the right and back out. */
import React, { useEffect } from 'react';
import { Modal, StatusBar, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { glide, quickGlide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { useModalPresence } from '../../motion/useModalPresence';

interface PageModalProps {
  visible: boolean;
  /** System back. */
  onRequestClose?: () => void;
  /** The page belongs to the editor and keeps the status bar symbols it already has. */
  keepStatusBar?: boolean;
  children: React.ReactNode;
}

/**
 * The one way a full page opens over the app: it glides in from the right on the app's curve and
 * leaves the same way, a little quicker (Android's own Modal slide moves up from the bottom and
 * ignores the app's curve). The page draws its own background.
 */
export function PageModal({ visible, onRequestClose, keepStatusBar = false, children }: PageModalProps) {
  const { width } = useWindowDimensions();
  const { darkHeader } = useTheme();
  const { mounted, begin, invalidate, finishExit } = useModalPresence(visible);
  const shown = useSharedValue(0);

  useEffect(() => {
    const version = begin();
    if (visible) {
      shown.set(glide(1));
    } else {
      shown.set(
        quickGlide(0, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(finishExit, version);
        })
      );
    }
    return invalidate;
  }, [visible, shown, begin, finishExit, invalidate]);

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
      {/* Light symbols belong to the dark header of the main tabs, not to a light page. */}
      {darkHeader && !keepStatusBar && <StatusBar barStyle="dark-content" />}
      <Animated.View style={[styles.fill, page]}>{children}</Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
