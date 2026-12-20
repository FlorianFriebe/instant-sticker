import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './ui/Text';
import { useTheme } from '../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../theme';
import { PressableScale } from '../motion';

export interface SettingsRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  right: React.ReactNode;
  onPress?: () => void;
  /** Home-only compact navigation: the subtitle remains available to screen readers. */
  compactHeight?: number;
  /** In compact mode, show the concise one-line subtitle visually when there is enough vertical room. */
  showSubtitle?: boolean;
  /** Optional tint for the rounded icon badge (defaults to `colors.segment`). */
  iconBg?: string;
}

/** One row in a settings card: icon badge, title + subtitle, control on the right. */
export const SettingsRow: React.FC<SettingsRowProps> = ({
  icon,
  title,
  subtitle,
  right,
  onPress,
  compactHeight,
  showSubtitle = false,
  iconBg,
}) => {
  const { colors } = useTheme();
  const compact = Boolean(compactHeight);
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={compact ? [title, subtitle].filter(Boolean).join(', ') : undefined}
      style={[styles.row, compact ? [styles.compactRow, { height: compactHeight }] : undefined]}
    >
      <View style={[styles.rowIcon, compact && styles.compactIcon, { backgroundColor: iconBg ?? colors.segment }]}>
        {icon}
      </View>
      <View style={styles.rowText}>
        <Text numberOfLines={compact ? 1 : undefined} style={[styles.rowTitle, compact && styles.compactTitle, { color: colors.textPrimary }]}>
          {title}
        </Text>
        {!compact && <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{subtitle}</Text>}
        {compact && showSubtitle && Boolean(subtitle) && (
          <Text numberOfLines={1} style={[styles.compactSub, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </PressableScale>
  );
};


const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.md,
  },
  compactRow: { paddingVertical: 0, paddingHorizontal: Space.md, gap: Space.md, minHeight: 48 },
  compactIcon: { width: 34, height: 34, borderRadius: Radii.control },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: Space.xxs,
  },
  rowTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  compactTitle: {
    fontSize: FontSize.md,
  },
  rowSub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.35,
  },
  compactSub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.xs,
    lineHeight: FontSize.xs * 1.3,
  },
});
