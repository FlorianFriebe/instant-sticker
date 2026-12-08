/** Plain heading above one part of a tool tab when its sub-tabs stand below each other (tablet side panel). */
import { StyleSheet } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { Text } from './Text';

export function SectionTitle({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.md, paddingTop: Space.xs },
});
