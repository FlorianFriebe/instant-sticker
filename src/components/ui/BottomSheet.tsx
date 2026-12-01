import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';

interface BottomSheetProps {
  children: React.ReactNode;
  /** Show the small drag handle at the top. */
  handle?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Docked sheet at the bottom of a screen (editor tools, pack picker, share).
 * Layout only: the screen decides when it is shown.
 */
export function BottomSheet({ children, handle = true, style }: BottomSheetProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.sheet, { backgroundColor: colors.sheet }, style]}>
      {handle ? <View style={[styles.handle, { backgroundColor: colors.handle }]} /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Space.xl,
    gap: Space.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginBottom: Space.xs,
  },
});
