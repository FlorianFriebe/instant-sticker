import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Button } from '../ui';

interface EmptyStateProps {
  /** Icon shown on the front card of the illustration. */
  icon: React.ReactNode;
  title: string;
  text: string;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
}

/** Centered illustration (three tilted cards) with title, text and one button. */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  text,
  actionLabel,
  actionIcon,
  onAction,
}) => {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={styles.art}>
        <View style={[styles.back, styles.backLeft, { backgroundColor: colors.handle }]} />
        <View style={[styles.back, styles.backRight, { backgroundColor: colors.handle }]} />
        <View style={[styles.front, { backgroundColor: colors.card }]}>{icon}</View>
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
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
  art: { width: 150, height: 120 },
  back: { position: 'absolute', top: 14, width: 70, height: 92, borderRadius: Radii.lg },
  backLeft: { left: 10, transform: [{ rotate: '-8deg' }] },
  backRight: { right: 10, transform: [{ rotate: '8deg' }] },
  front: {
    position: 'absolute',
    left: 38,
    top: 4,
    width: 74,
    height: 100,
    borderRadius: Radii.lg + 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.display, textAlign: 'center' },
  text: { fontFamily: Fonts.regular, fontSize: FontSize.md, lineHeight: FontSize.md * 1.45, textAlign: 'center' },
  action: { marginTop: Space.xs + 2 },
});
