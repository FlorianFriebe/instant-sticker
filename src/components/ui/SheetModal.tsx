import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, type LayoutChangeEvent, Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../../ThemeContext';
import { Motion } from '../../theme';

interface SheetModalProps {
  visible: boolean;
  /** Back, a tap on the dimmed backdrop. The sheet's handle calls it too. */
  onClose: () => void;
  /**
   * "slide" for sheets that come with the keyboard (new pack): the sheet slides
   * up while the dimmed backdrop only fades in, so it never travels with it.
   */
  animationType?: 'fade' | 'slide';
  /** Lift the sheet above the keyboard (sheets with a text field). */
  avoidKeyboard?: boolean;
  children: React.ReactNode;
}

/**
 * Modal for a `BottomSheet`: dimmed backdrop, drawn edge to edge under the
 * status and navigation bar, with its own safe-area and gesture roots. A Modal
 * is a separate Android window, so the app's insets do not apply inside it;
 * without this the bottom of a sheet ends up under the navigation bar.
 */
export function SheetModal({ visible, onClose, animationType = 'fade', avoidKeyboard = false, children }: SheetModalProps) {
  const { colors } = useTheme();
  const Body = avoidKeyboard ? KeyboardAvoidingView : React.Fragment;
  const bodyProps = avoidKeyboard ? { behavior: 'padding' as const, style: styles.fill } : {};
  const slide = useSheetSlide(visible, animationType === 'slide');
  return (
    <Modal
      visible={slide.mounted}
      transparent
      animationType={animationType === 'slide' ? 'none' : animationType}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <GestureHandlerRootView style={[styles.fill, styles.bottom]}>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop }, slide.backdropStyle]}
          />
          <Body {...bodyProps}>
            <Pressable style={styles.fill} onPress={onClose} accessibilityLabel="Schließen" />
            <Animated.View key={slide.openCount} onLayout={slide.onSheetLayout} style={slide.sheetStyle}>
              {children}
            </Animated.View>
          </Body>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </Modal>
  );
}

/**
 * Own slide-in for "slide" sheets. Android's Modal slide moves the whole window,
 * backdrop included; here only the sheet moves and the backdrop fades. The modal
 * stays open until the sheet has left the screen.
 */
function useSheetSlide(visible: boolean, enabled: boolean) {
  const [mounted, setMounted] = useState(visible);
  // Every opening gets a fresh sheet, so nothing from the last close (a sheet
  // dragged down by its handle) carries over while the modal was still fading out.
  const [openCount, setOpenCount] = useState(0);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setOpenCount((n) => n + 1);
  }
  const progress = useSharedValue(enabled ? 0 : 1);
  const sheetHeight = useSharedValue(0);
  const { height: screenHeight } = useWindowDimensions();

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (!enabled) return;
    if (visible) {
      progress.set(withSpring(1, Motion.heavy));
    } else {
      progress.set(
        withSpring(0, Motion.heavy, (done) => {
          if (done) scheduleOnRN(setMounted, false);
        })
      );
    }
  }, [visible, enabled, progress]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() => {
    const travel = sheetHeight.get() || screenHeight;
    return { transform: [{ translateY: (1 - progress.get()) * travel }] };
  });
  const onSheetLayout = (e: LayoutChangeEvent) => {
    sheetHeight.set(e.nativeEvent.layout.height);
  };
  return { mounted: enabled ? mounted : visible, openCount, backdropStyle, sheetStyle, onSheetLayout };
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
});
