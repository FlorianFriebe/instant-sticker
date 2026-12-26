import React, { memo, useEffect, useState } from 'react';
import { KeyboardAvoidingView, type LayoutChangeEvent, Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { quickGlide } from '../../motion';
import { useModalPresence } from '../../motion/useModalPresence';
import { SheetLayout } from '../../theme';
import { useTheme } from '../../ThemeContext';

interface SheetModalProps {
  visible: boolean;
  /** Back, a tap on the dimmed backdrop. The sheet's handle calls it too. */
  onClose: () => void;
  /** Lift the sheet above the keyboard (sheets with a text field). */
  avoidKeyboard?: boolean;
  children: React.ReactNode;
}

/**
 * Modal for a `BottomSheet`: dimmed backdrop, drawn edge to edge under the
 * status and navigation bar, with its own safe-area and gesture roots. A Modal
 * is a separate Android window, so the app's insets do not apply inside it;
 * without this the bottom of a sheet ends up under the navigation bar.
 *
 * Every sheet rises from below and sinks away again (`quickGlide()`) while the
 * dimmed backdrop only fades.
 */
export function SheetModal({ visible, onClose, avoidKeyboard = false, children }: SheetModalProps) {
  const { colors } = useTheme();
  const Body = avoidKeyboard ? KeyboardAvoidingView : React.Fragment;
  const bodyProps = avoidKeyboard ? { behavior: 'padding' as const, style: styles.fill } : {};
  const slide = useSheetSlide(visible);
  return (
    <Modal
      visible={slide.mounted}
      transparent
      animationType="none"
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
            <Animated.View
              key={slide.openCount}
              onLayout={slide.onSheetLayout}
              pointerEvents={visible ? 'auto' : 'none'}
              style={[styles.sheet, slide.sheetStyle]}
            >
              <SheetContent open={visible}>{children}</SheetContent>
            </Animated.View>
          </Body>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </Modal>
  );
}

/**
 * Keeps showing the last content while the sheet sinks away: callers usually drop it
 * (`{pack && …}`) in the same moment they close the sheet.
 */
const SheetContent = memo(
  function SheetContent({ children }: { open: boolean; children: React.ReactNode }) {
    return children;
  },
  (_, next) => !next.open
);

/**
 * Own slide-in for sheets. Android's Modal slide moves the whole window,
 * backdrop included; here only the sheet moves and the backdrop fades. The modal
 * stays open until the sheet has left the screen.
 */
function useSheetSlide(visible: boolean) {
  const { mounted, begin, invalidate, finishExit } = useModalPresence(visible);
  // Every opening gets a fresh sheet, so nothing from the last close (a sheet
  // dragged down by its handle) carries over while the modal was still fading out.
  const [openCount, setOpenCount] = useState(0);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setOpenCount((n) => n + 1);
  }
  const progress = useSharedValue(0);
  const sheetHeight = useSharedValue(0);
  const { height: screenHeight } = useWindowDimensions();

  useEffect(() => {
    const version = begin();
    if (visible) {
      progress.set(quickGlide(1));
    } else {
      progress.set(
        quickGlide(0, (done) => {
          'worklet';
          if (done) scheduleOnRN(finishExit, version);
        })
      );
    }
    return invalidate;
  }, [visible, progress, begin, finishExit, invalidate]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() => {
    const travel = sheetHeight.get() || screenHeight;
    return { transform: [{ translateY: (1 - progress.get()) * travel }] };
  });
  const onSheetLayout = (e: LayoutChangeEvent) => {
    sheetHeight.set(e.nativeEvent.layout.height);
  };
  return { mounted, openCount, backdropStyle, sheetStyle, onSheetLayout };
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
  // Phones: full width. Tablets and wide windows: centred, no wider than a large phone.
  sheet: { width: '100%', maxWidth: SheetLayout.maxWidth, alignSelf: 'center' },
});
