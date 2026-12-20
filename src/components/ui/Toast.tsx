/** Floating top status pill with accent icon badge (confirmations, refresh feedback, short notices). */
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { CheckCircle, Info } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Elevation, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from './Text';

interface ToastProps {
  message: string;
  /** Visual tone: 'success' (accent check, default) or 'info' (accent info badge). */
  tone?: 'success' | 'info';
  /** Optional action on the right, e.g. "Rückgängig". */
  actionLabel?: string;
  onAction?: () => void;
}

const [X1, Y1, X2, Y2] = Motion.glide.bezier;
const EASE = Easing.bezier(X1, Y1, X2, Y2);
const ENTER = FadeInUp.duration(Motion.fadeMs).easing(EASE);
const EXIT = FadeOutUp.duration(140).easing(EASE);

export function Toast({ message, tone = 'success', actionLabel, onAction }: ToastProps) {
  const { colors } = useTheme();
  const isInfo = tone === 'info';
  return (
    <Animated.View
      entering={ENTER}
      exiting={EXIT}
      style={[styles.pill, { backgroundColor: colors.card, borderColor: colors.line }]}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.iconBadge, { backgroundColor: colors.accentSurface }]}>
        {isInfo ? (
          <Info size={16} color={colors.accent} weight="fill" />
        ) : (
          <CheckCircle size={16} color={colors.accent} weight="fill" />
        )}
      </View>
      <Text numberOfLines={2} style={[styles.message, { color: colors.textPrimary }]}>
        {message}
      </Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.action, { color: colors.accentText }]}>{actionLabel}</Text>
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
    elevation: 6,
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
