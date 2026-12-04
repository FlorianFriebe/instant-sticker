import { Platform, StatusBar, StyleSheet } from 'react-native';
import { Fonts, FontSize, Radii, Space } from '../../theme';

/** Top inset: the Packs tab draws edge-to-edge behind the status bar. */
export const STATUS_BAR_INSET = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

/** Layout shared by the pack list, pack detail and edit views. Colours come from `useTheme()`. */
export const sharedStyles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.md,
  },
  spacer: {
    flex: 1,
  },
  /** Pill button with a label in the top bar ("Auswählen", "Abbrechen"). */
  pillBtn: {
    height: 44,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs + 2,
  },
  pillBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  sectionLabel: {
    paddingHorizontal: Space.xs,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    letterSpacing: 0.5,
  },
  hint: {
    paddingHorizontal: Space.xs,
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.4,
  },
});
