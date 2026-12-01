import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Space } from '../../theme';
import type { BorderStyle } from '../../types';
import { BORDER_OPTIONS, CORNER_OPTIONS } from './editorOptions';
import { toolStyles } from './toolStyles';

interface StyleToolsProps {
  cornerRadiusRatio: number;
  onSelectCorner: (ratio: number) => void;
  borderStyle: BorderStyle;
  onSelectBorder: (style: BorderStyle) => void;
  thickBorder: boolean;
  onToggleThickBorder: () => void;
}

/** Corner radius presets and border color/thickness. */
export const StyleTools: React.FC<StyleToolsProps> = ({
  cornerRadiusRatio,
  onSelectCorner,
  borderStyle,
  onSelectBorder,
  thickBorder,
  onToggleThickBorder,
}) => (
  <View style={styles.styleStack}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={toolStyles.hRow}
    >
      <Text style={toolStyles.subLabel}>Ecken</Text>
      {CORNER_OPTIONS.map((opt) => {
        const active = Math.abs(cornerRadiusRatio - opt.value) < 0.005;
        return (
          <Pressable
            key={opt.id}
            onPress={() => onSelectCorner(opt.value)}
            style={[styles.cornerIconBtn, active && toolStyles.chipActive]}
          >
            <View
              style={[
                styles.cornerGlyph,
                {
                  borderRadius: opt.iconRadius,
                  borderColor: active ? Colors.accent : Colors.textSecondary,
                },
              ]}
            />
          </Pressable>
        );
      })}
    </ScrollView>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={toolStyles.hRow}
    >
      <Text style={toolStyles.subLabel}>Rand</Text>
      {BORDER_OPTIONS.map((opt) => {
        const active = borderStyle === opt.value;
        return (
          <Pressable
            key={opt.label}
            onPress={() => onSelectBorder(opt.value)}
            style={[toolStyles.chip, active && toolStyles.chipActive]}
          >
            <Text
              style={[toolStyles.chipText, active && toolStyles.chipTextActive]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
      {borderStyle !== 'none' && (
        <Pressable
          onPress={onToggleThickBorder}
          style={[toolStyles.chip, thickBorder && toolStyles.chipActive]}
        >
          <Text
            style={[
              toolStyles.chipText,
              thickBorder && toolStyles.chipTextActive,
            ]}
          >
            {thickBorder ? 'Dick' : 'Dünn'}
          </Text>
        </Pressable>
      )}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  styleStack: {
    gap: Space.sm,
  },
  cornerIconBtn: {
    width: 38,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerGlyph: {
    width: 18,
    height: 18,
    borderWidth: 2,
  },
});
