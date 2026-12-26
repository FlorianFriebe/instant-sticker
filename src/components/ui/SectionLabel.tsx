/** The one small heading above a group (settings card, part of a sheet): normal spelling, never capitals. */
import { StyleSheet } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { Text } from './Text';

export function SectionLabel({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text accessibilityRole="header" style={[styles.label, { color: colors.textSecondary }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: { paddingHorizontal: Space.xs, fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
