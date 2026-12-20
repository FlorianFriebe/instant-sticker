/** Modern floating top status pill with status icon (confirmations, refresh feedback, short notices). */
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { CheckCircle, Info } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Brand, Elevation, Fonts, FontSize, Radii, Space } from '../../theme';
import { Text } from './Text';

interface ToastProps {
  message: string;
  /** Visual tone: 'success' (green check, default) or 'info' (accent info badge). */
  tone?: 'success' | 'info';
  /** Optional action on the right, e.g. "Rückgängig". */
  actionLabel?: string;
  onAction?: () => void;
}

const ENTER = FadeInUp.springify().damping(18).stiffness(220);
const EXIT = FadeOutUp.duration(180);

export function Toast({ message, tone = 'success', actionLabel, onAction }: ToastProps) {
  const { colors } = useTheme();
  const isInfo = tone === 'info';
  return (
    <Animated.View
      entering={ENTER}
      exiting={EXIT}
      style={[styles.pill, { backgroundColor: colors.nav, borderColor: colors.navBorder }]}
      accessibilityLiveRegion="polite"
    >
      <View
        style={[
          styles.iconBadge,
          { backgroundColor: isInfo ? colors.accentSurface : colors.successSurface },
        ]}
      >
        {isInfo ? (
          <Info size={16} color={colors.accent} weight="fill" />
        ) : (
          <CheckCircle size={16} color={colors.success} weight="fill" />
        )}
      </View>
      <Text numberOfLines={2} style={[styles.message, { color: Brand.white }]}>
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
  pill: {
    alignSelf: 'center',
    maxWidth: '100%',
    minHeight: 44,
    borderRadius: Radii.pill,
    borderWidth: 1,
    paddingLeft: Space.sm + 2,
    paddingRight: Space.lg,
    paddingVertical: Space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm + 2,
    boxShadow: Elevation.navPill,
    elevation: 10,
  },
  iconBadge: {
    width: 26,
    height: 26,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flexShrink: 1,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  action: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.sm,
    marginLeft: Space.xs,
  },
});
