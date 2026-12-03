import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Elevation, Fonts, FontSize, Radii, Space } from '../../theme';

export interface DialItem<K extends string> {
  key: K;
  label: string;
  /** Current value under the label, e.g. "1:1" or "10 px". */
  value: string;
  icon: (color: string) => React.ReactNode;
}

interface ToolDialProps<K extends string> {
  items: DialItem<K>[];
  active: K;
  onSelect: (key: K) => void;
}

const BUTTON = 50;

/**
 * Row of round tool buttons, each with its name and current value. The active
 * tool is orange with a soft orange glow; its controls show below the row.
 */
export function ToolDial<K extends string>({ items, active, onSelect }: ToolDialProps<K>) {
  const { colors } = useTheme();
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {items.map((it) => {
        const on = it.key === active;
        return (
          <PressableScale
            key={it.key}
            onPress={() => {
              if (on) return;
              haptic('select');
              onSelect(it.key);
            }}
            accessibilityRole="tab"
            accessibilityLabel={`${it.label}, ${it.value}`}
            accessibilityState={{ selected: on }}
            style={styles.item}
          >
            <View
              style={[
                styles.button,
                { backgroundColor: on ? colors.accent : colors.segment },
                on ? styles.glow : null,
              ]}
            >
              {it.icon(on ? colors.accentOn : colors.textPrimary)}
            </View>
            <Text style={[styles.label, { color: on ? colors.textPrimary : colors.textSecondary }]}>{it.label}</Text>
            <Text numberOfLines={1} style={[styles.value, { color: on ? colors.accent : colors.textSecondary }]}>
              {it.value}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  item: { flex: 1, alignItems: 'center' },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.xs,
  },
  glow: { boxShadow: Elevation.accentGlow },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  value: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
});
