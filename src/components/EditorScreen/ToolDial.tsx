import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { CropDial, Elevation, Fonts, FontSize, Radii, Space } from '../../theme';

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
  /** Z2 (#273): big circles over the head row and two grid rows (`CropDial`). */
  big?: boolean;
}

const BUTTON = 50;

/**
 * Row of round tool buttons, each with its name and current value. The active
 * tool is orange with a soft orange glow; its controls show below the row.
 * `big` makes the circles fill the head row and two grid rows (Zuschnitt).
 */
export function ToolDial<K extends string>({ items, active, onSelect, big = false }: ToolDialProps<K>) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, big ? styles.bigRow : null]} accessibilityRole="tablist">
      {items.map((it) => {
        const on = it.key === active;
        return (
          <PressableScale
            key={it.key}
            onPress={() => {
              if (on) return;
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
                big ? styles.bigButton : null,
                { backgroundColor: on ? colors.accent : colors.segment },
                on ? styles.glow : null,
              ]}
            >
              {it.icon(on ? colors.accentOn : colors.textPrimary)}
            </View>
            <Text style={[styles.label, big ? styles.bigLabel : null, { color: on ? colors.textPrimary : colors.textSecondary }]}>{it.label}</Text>
            <Text numberOfLines={1} style={[styles.value, big ? styles.bigValue : null, { color: on ? colors.accent : colors.textSecondary }]}>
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
  bigRow: { height: CropDial.height, alignItems: 'center' },
  bigButton: { width: CropDial.circle, height: CropDial.circle, marginBottom: Space.sm },
  bigLabel: { fontSize: FontSize.lg, lineHeight: FontSize.lg * 1.3 },
  bigValue: { fontSize: FontSize.body, lineHeight: FontSize.body * 1.3 },
  glow: { boxShadow: Elevation.accentGlow },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  value: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
});
