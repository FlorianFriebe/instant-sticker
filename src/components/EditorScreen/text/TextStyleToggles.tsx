import { Pressable, StyleSheet, View, type TextStyle } from 'react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { MemeTextStyle } from '../../../types';

type ToggleKey = 'bold' | 'italic' | 'underline' | 'strike' | 'caps';

interface TextStyleTogglesProps {
  style: MemeTextStyle;
  onToggle: (key: ToggleKey) => void;
}

const TOGGLES: { key: ToggleKey; label: string; a11y: string; glyph: TextStyle }[] = [
  { key: 'bold', label: 'B', a11y: 'Fett', glyph: { fontFamily: Fonts.bold } },
  { key: 'italic', label: 'I', a11y: 'Kursiv', glyph: { fontStyle: 'italic' } },
  { key: 'underline', label: 'U', a11y: 'Unterstrichen', glyph: { textDecorationLine: 'underline' } },
  { key: 'strike', label: 'S', a11y: 'Durchgestrichen', glyph: { textDecorationLine: 'line-through' } },
  { key: 'caps', label: 'AA', a11y: 'Großbuchstaben', glyph: { fontFamily: Fonts.bold } },
];

/** Bold / italic / underline / strike-through / caps toggles for the meme text. */
export function TextStyleToggles({ style, onToggle }: TextStyleTogglesProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {TOGGLES.map((t) => {
        const on = style[t.key];
        return (
          <Pressable
            key={t.key}
            onPress={() => onToggle(t.key)}
            accessibilityRole="switch"
            accessibilityLabel={t.a11y}
            accessibilityState={{ checked: on }}
            style={[styles.toggle, { backgroundColor: on ? colors.inverse : colors.segment }]}
          >
            <Text style={[styles.glyph, { color: on ? colors.inverseText : colors.textPrimary }, t.glyph]}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.sm },
  toggle: {
    flex: 1,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
