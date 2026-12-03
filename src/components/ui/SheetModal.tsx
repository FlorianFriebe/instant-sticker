import React from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTheme } from '../../ThemeContext';

interface SheetModalProps {
  visible: boolean;
  /** Back, a tap on the dimmed backdrop. The sheet's handle calls it too. */
  onClose: () => void;
  /** "slide" for sheets that come with the keyboard (new pack). */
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
  return (
    <Modal
      visible={visible}
      transparent
      animationType={animationType}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <GestureHandlerRootView style={[styles.fill, styles.bottom, { backgroundColor: colors.backdrop }]}>
          <Body {...bodyProps}>
            <Pressable style={styles.fill} onPress={onClose} accessibilityLabel="Schließen" />
            {children}
          </Body>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
});
