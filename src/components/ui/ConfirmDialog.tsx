/** App-style question dialog (centred card, round icon, title, text, orange and grey button); replaces system alerts. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { Button } from './Button';
import { DialogCard } from './DialogCard';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space } from '../../theme';

interface ConfirmDialogProps {
  visible: boolean;
  /** Icon inside the orange circle, about 30 dp. */
  icon: React.ReactNode;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** The action cannot be taken back: red button and red icon circle. */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ICON = 64;

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  icon,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Abbrechen',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  const { colors } = useTheme();
  return (
    <DialogCard visible={visible} onRequestClose={onCancel}>
      <View style={[styles.icon, danger ? { backgroundColor: colors.dangerSurface } : null]}>{icon}</View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{message}</Text>
      <View style={styles.actions}>
        <Button label={confirmLabel} variant={danger ? 'danger' : 'primary'} onPress={onConfirm} />
        <Button label={cancelLabel} variant="secondary" onPress={onCancel} />
      </View>
    </DialogCard>
  );
};

const styles = StyleSheet.create({
  icon: {
    width: ICON,
    height: ICON,
    borderRadius: Radii.pill,
    backgroundColor: Colors.accentSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title, textAlign: 'center' },
  text: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    lineHeight: FontSize.md * 1.45,
    textAlign: 'center',
  },
  actions: { alignSelf: 'stretch', gap: Space.sm, marginTop: Space.xs },
});
