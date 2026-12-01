import { StyleSheet } from 'react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';

/** Chips, rows and labels shared by the editor's tool panels. */
export const toolStyles = StyleSheet.create({
  hRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: Space.sm,
  },
  subLabel: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    textTransform: 'uppercase',
    width: 44,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  chipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
});
