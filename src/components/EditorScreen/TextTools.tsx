import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { TextSizePreset } from '../../types';
import { SegmentedTabs } from '../ui';
import { ToolSection } from './ToolSection';

interface TextToolsProps {
  topText: string;
  onChangeTopText: (text: string) => void;
  bottomText: string;
  onChangeBottomText: (text: string) => void;
  textSizePreset: TextSizePreset;
  onSelectTextSize: (size: TextSizePreset) => void;
}

type Field = 'top' | 'bottom';

/** Meme text (top/bottom) and S/M/L size. */
export const TextTools: React.FC<TextToolsProps> = ({
  topText,
  onChangeTopText,
  bottomText,
  onChangeBottomText,
  textSizePreset,
  onSelectTextSize,
}) => {
  const { colors } = useTheme();
  const [focused, setFocused] = useState<Field | null>(null);
  const hasText = topText.length > 0 || bottomText.length > 0;

  const input = (field: Field, value: string, onChange: (t: string) => void, placeholder: string) => (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.textSecondary}
      onFocus={() => setFocused(field)}
      onBlur={() => setFocused((f) => (f === field ? null : f))}
      maxLength={40}
      style={[
        styles.input,
        {
          color: colors.textPrimary,
          backgroundColor: colors.segment,
          borderColor: focused === field ? colors.accent : 'transparent',
        },
      ]}
    />
  );

  return (
    <View style={styles.stack}>
      <ToolSection
        label="Text"
        value={
          hasText ? (
            <Pressable
              onPress={() => {
                onChangeTopText('');
                onChangeBottomText('');
              }}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text style={[styles.clear, { color: colors.accent }]}>Leeren</Text>
            </Pressable>
          ) : undefined
        }
      >
        <View style={styles.inputs}>
          {input('top', topText, onChangeTopText, 'Oben')}
          {input('bottom', bottomText, onChangeBottomText, 'Unten')}
        </View>
      </ToolSection>
      <ToolSection label="Größe">
        <SegmentedTabs
          height={36}
          options={(['S', 'M', 'L'] as TextSizePreset[]).map((sz) => ({ value: sz, label: sz }))}
          value={textSizePreset}
          onChange={onSelectTextSize}
        />
      </ToolSection>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  inputs: { flexDirection: 'row', gap: Space.sm },
  input: {
    flex: 1,
    height: 48,
    borderRadius: Radii.lg,
    borderWidth: 2,
    paddingHorizontal: Space.md,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  clear: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
