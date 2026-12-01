import { StyleSheet } from 'react-native';
import { Colors, FontSize, FontWeight } from '../../theme';

export const formStyles = StyleSheet.create({
  label: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});
