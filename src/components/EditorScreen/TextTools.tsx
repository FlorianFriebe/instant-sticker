import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { MemeTextStyle, OutlineWidth } from '../../types';
import { SegmentedTabs } from '../ui';
import { ColorRow } from './ColorRow';
import { FONT_OPTIONS, OUTLINE_WIDTH_OPTIONS } from './editorOptions';
import { TextStyleToggles } from './TextStyleToggles';
import { ToolSection } from './ToolSection';

interface TextToolsProps {
  topText: string;
  onChangeTopText: (text: string) => void;
  bottomText: string;
  onChangeBottomText: (text: string) => void;
  /** Puts both texts back to their default place and size. */
  onResetPositions: () => void;
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

type Field = 'top' | 'bottom';

/** Meme text (top/bottom), position hint, font, style toggles, colour and outline. */
export const TextTools: React.FC<TextToolsProps> = ({
  topText,
  onChangeTopText,
  bottomText,
  onChangeBottomText,
  onResetPositions,
  textStyle,
  onChangeTextStyle,
  recentColors,
  onRememberColor,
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
        {hasText ? (
          <View style={styles.hintRow}>
            <Text style={[styles.hint, { color: colors.textSecondary }]}>
              Im Bild ziehen zum Verschieben, Ecke ziehen zum Vergrößern.
            </Text>
            <Pressable onPress={onResetPositions} accessibilityRole="button" hitSlop={8}>
              <Text style={[styles.clear, { color: colors.accent }]}>Zurücksetzen</Text>
            </Pressable>
          </View>
        ) : null}
      </ToolSection>
      <ToolSection label="Schrift">
        <SegmentedTabs
          height={36}
          options={FONT_OPTIONS}
          value={textStyle.font}
          onChange={(font) => onChangeTextStyle({ font })}
        />
        <TextStyleToggles
          style={textStyle}
          onToggle={(key) => onChangeTextStyle({ [key]: !textStyle[key] })}
        />
      </ToolSection>
      <ToolSection label="Farbe">
        <ColorRow
          id="text-color"
          value={textStyle.color}
          onSelect={(hex) => {
            if (hex) onChangeTextStyle({ color: hex });
          }}
          recent={recentColors}
          onRemember={onRememberColor}
        />
      </ToolSection>
      <ToolSection label="Kontur">
        <ColorRow
          id="outline-color"
          value={textStyle.outlineWidth === 'none' ? null : textStyle.outlineColor}
          allowNone
          onSelect={(hex) =>
            onChangeTextStyle(
              hex === null
                ? { outlineWidth: 'none' }
                : {
                    outlineColor: hex,
                    outlineWidth: textStyle.outlineWidth === 'none' ? 'thick' : textStyle.outlineWidth,
                  }
            )
          }
          recent={recentColors}
          onRemember={onRememberColor}
        />
        {textStyle.outlineWidth !== 'none' ? (
          <SegmentedTabs<OutlineWidth>
            height={36}
            options={OUTLINE_WIDTH_OPTIONS}
            value={textStyle.outlineWidth}
            onChange={(outlineWidth) => onChangeTextStyle({ outlineWidth })}
          />
        ) : null}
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
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  hint: { flex: 1, fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
