import { StyleSheet } from 'react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';

/** Styles used by both the pack list and the pack detail view. */
export const sharedStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Space.md,
  },
  topRight: {
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: Colors.bg,
    color: Colors.textPrimary,
    borderRadius: Radii.md,
    paddingHorizontal: Space.md,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: FontSize.md,
  },
  saveSmallBtn: {
    marginLeft: 'auto',
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  saveSmallText: {
    color: Colors.accentOn,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.xl,
    alignItems: 'center',
    gap: Space.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyDesc: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    textAlign: 'center',
    lineHeight: 18,
  },
});
