import { Pressable, StyleSheet } from 'react-native';
import { Text } from './Text';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { barIn, barOut } from '../../motion';
import Animated from 'react-native-reanimated';

interface ToastProps {
  message: string;
  /** Optional action on the right, e.g. "Rückgängig". */
  actionLabel?: string;
  onAction?: () => void;
}

/** Inverted snackbar at the bottom of the screen (undo after delete, short confirmations). */
export function Toast({ message, actionLabel, onAction }: ToastProps) {
  const { colors } = useTheme();
  return (
    <Animated.View entering={barIn} exiting={barOut} style={[styles.toast, { backgroundColor: colors.inverse }]} accessibilityLiveRegion="polite">
      <Text numberOfLines={2} style={[styles.message, { color: colors.inverseText }]}>
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.action, { color: colors.accent }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    minHeight: 52,
    borderRadius: Radii.lg,
    paddingHorizontal: Space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  message: { flex: 1, fontFamily: Fonts.medium, fontSize: FontSize.md },
  action: { fontFamily: Fonts.bold, fontSize: FontSize.md },
});
