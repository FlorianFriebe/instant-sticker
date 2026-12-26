/** The one text field for names and searches: 52 high, orange frame while typing, optional counter "4 / 32". */
import { useState } from 'react';
import { StyleSheet, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Text, TextInput } from './Text';

const HEIGHT = 52;

interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  value: string;
  /** Shows how much of `maxLength` is used. */
  counter?: boolean;
}

export function TextField({ counter = false, value, maxLength, onFocus, onBlur, autoFocus, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(autoFocus === true);
  return (
    <View style={[styles.box, { backgroundColor: colors.card, borderColor: focused ? colors.accent : colors.line }]}>
      <TextInput
        value={value}
        maxLength={maxLength}
        autoFocus={autoFocus}
        placeholderTextColor={colors.textSecondary}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, { color: colors.textPrimary }]}
        {...rest}
      />
      {counter && maxLength ? (
        <Text style={[styles.counter, { color: colors.textSecondary }]}>
          {value.length} / {maxLength}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: HEIGHT,
    borderRadius: Radii.lg,
    borderWidth: 2,
    paddingHorizontal: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  input: { flex: 1, padding: 0, fontFamily: Fonts.medium, fontSize: FontSize.lg },
  counter: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
