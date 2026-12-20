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
}

/** One row in a settings card: icon tile, title + subtitle, control on the right. */
export const SettingsRow: React.FC<SettingsRowProps> = ({ icon, title, subtitle, right, onPress, compactHeight }) => {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={compactHeight ? [title, subtitle].filter(Boolean).join(', ') : undefined}
      style={[styles.row, compactHeight ? [styles.compactRow, { height: compactHeight }] : undefined]}
    >
      <View style={[styles.rowIcon, compactHeight ? styles.compactIcon : { backgroundColor: colors.segment }]}>{icon}</View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{title}</Text>
        {!compactHeight && <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{subtitle}</Text>}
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
  compactRow: { paddingVertical: 0, paddingHorizontal: Space.md, gap: Space.sm, minHeight: 48 },
  compactIcon: { width: 24, height: 24 },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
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
  rowSub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.35,
  },
});
