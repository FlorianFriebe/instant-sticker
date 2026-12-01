import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii } from '../../theme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedTabsProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 44 for editor tabs, 36 for inline choices (formats, presets). */
  height?: 44 | 36;
}

/** Equal-width segments with centred labels (editor tabs, format and preset pickers). */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  height = 44,
}: SegmentedTabsProps<T>) {
  const { colors } = useTheme();
  return (
    <View style={[styles.track, { height, backgroundColor: colors.segment }]} accessibilityRole="tablist">
      {options.map((opt) => {
        const on = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.cell, on && { backgroundColor: colors.segmentOn }]}
          >
            {opt.icon}
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: on ? colors.textPrimary : colors.textSecondary, fontFamily: on ? Fonts.semibold : Fonts.medium },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: Radii.pill,
    padding: 3,
  },
  cell: {
    flex: 1,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  label: { fontSize: FontSize.body },
});
