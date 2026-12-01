import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { modeLabel, type EditorMode } from './editorOptions';

interface ModeBarProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  /** Animated media get "Trimmen", still images "Freistellen". */
  isAnimated: boolean;
}

/** Text tabs at the top of the editor sheet; equal-width cells, orange underline. */
export const ModeBar: React.FC<ModeBarProps> = ({ mode, onSelectMode, isAnimated }) => {
  const { colors } = useTheme();
  const modes: EditorMode[] = isAnimated
    ? ['crop', 'style', 'text', 'trim']
    : ['crop', 'style', 'text', 'cutout'];

  return (
    <View style={[styles.bar, { borderColor: colors.line }]} accessibilityRole="tablist">
      {modes.map((id) => {
        const active = mode === id;
        return (
          <Pressable
            key={id}
            onPress={() => onSelectMode(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={styles.tab}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: active ? colors.textPrimary : colors.textSecondary,
                  fontFamily: active ? Fonts.semibold : Fonts.medium,
                },
              ]}
            >
              {modeLabel(id)}
            </Text>
            <View style={[styles.underline, active && { backgroundColor: colors.accent }]} />
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: Space.sm,
    gap: Space.sm,
  },
  label: { fontSize: FontSize.body },
  underline: { alignSelf: 'stretch', height: 3, borderRadius: 2 },
});
