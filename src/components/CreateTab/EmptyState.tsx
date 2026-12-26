import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { Button } from '../ui';
import artDark from '../../../assets/images/empty-state-dark.png';
import artLight from '../../../assets/images/empty-state-light.png';

/** Sticker with the magnet (source: assets/brand/illustrations), rendered at 180 × 148 dp. */

interface EmptyStateProps {
  title: string;
  text: string;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
}

/** Centered illustration (sticker with the magnet) with title, text and one button. */
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  text,
  actionLabel,
  actionIcon,
  onAction,
}) => {
  const { colors, isDark } = useTheme();
  return (
    <View style={styles.wrap}>
      <Image source={isDark ? artDark : artLight} style={styles.art} accessibilityIgnoresInvertColors />
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{text}</Text>
      {actionLabel && onAction && (
        <Button label={actionLabel} icon={actionIcon} onPress={onAction} style={styles.action} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: Space.md + 2,
    paddingHorizontal: Space.xl + Space.md,
    paddingVertical: Space.xl * 2,
  },
  art: { width: 180, height: 148 },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.display, textAlign: 'center' },
  text: { fontFamily: Fonts.regular, fontSize: FontSize.md, lineHeight: FontSize.md * 1.45, textAlign: 'center' },
  action: { marginTop: Space.xs + 2 },
});
