import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretDown, CaretUp } from 'phosphor-react-native';
import Svg, { Defs, Circle, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { ColorPicker } from './ColorPicker';
import { SWATCH_COLORS } from './editorOptions';

interface ColorRowProps {
  /** Selected colour, or null for "none" (only when `allowNone`). */
  value: string | null;
  onSelect: (hex: string | null) => void;
  allowNone?: boolean;
  recent: string[];
  onRemember: (hex: string) => void;
  /** Unique per row, used for SVG gradient ids. */
  id: string;
  /** Extra control at the end of the row (e.g. outline width). */
  trailing?: React.ReactNode;
}

const SIZE = 34;

/** Colour swatches plus "Eigene", which expands the custom picker only when tapped. */
export function ColorRow({ value, onSelect, allowNone = false, recent, onRemember, id, trailing }: ColorRowProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const isPreset = value === null || SWATCH_COLORS.some((c) => c.hex === value);
  const customActive = !isPreset || open;

  const ring = (active: boolean) => [styles.ring, { borderColor: active ? colors.accent : 'transparent' }];

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        {allowNone ? (
          <Pressable
            onPress={() => {
              setOpen(false);
              onSelect(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Keine"
            style={ring(value === null)}
          >
            <View style={[styles.swatch, { backgroundColor: colors.segment, borderColor: colors.line }]}>
              <View style={[styles.slash, { backgroundColor: colors.textSecondary }]} />
            </View>
          </Pressable>
        ) : null}
        {SWATCH_COLORS.map((c) => (
          <Pressable
            key={c.hex}
            onPress={() => {
              setOpen(false);
              onSelect(c.hex);
            }}
            accessibilityRole="button"
            accessibilityLabel={c.label}
            style={ring(value === c.hex && !open)}
          >
            <View style={[styles.swatch, { backgroundColor: c.hex, borderColor: colors.line }]} />
          </Pressable>
        ))}
        <Pressable
          onPress={() => {
            setOpen((o) => !o);
            if (isPreset) onSelect(value && value !== '#FFFFFF' && value !== '#111111' ? value : '#3D7BFF');
          }}
          accessibilityRole="button"
          accessibilityLabel="Eigene Farbe"
          style={[
            styles.custom,
            { backgroundColor: colors.segment, borderColor: customActive ? colors.accent : 'transparent' },
          ]}
        >
          <Svg width={18} height={18}>
            <Defs>
              <LinearGradient id={`${id}-dot`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FF3B3B" />
                <Stop offset="0.5" stopColor="#3DDC84" />
                <Stop offset="1" stopColor="#3D7BFF" />
              </LinearGradient>
            </Defs>
            <Circle cx={9} cy={9} r={9} fill={!isPreset && value ? value : `url(#${id}-dot)`} />
          </Svg>
          <Text style={[styles.customText, { color: colors.textPrimary }]}>Eigene</Text>
          {open ? (
            <CaretUp size={12} color={colors.textSecondary} weight="bold" />
          ) : (
            <CaretDown size={12} color={colors.textSecondary} weight="bold" />
          )}
        </Pressable>
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
      {open && value ? (
        <ColorPicker id={id} value={value} onChange={onSelect} onCommit={onRemember} recent={recent} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  ring: {
    width: SIZE + 6,
    height: SIZE + 6,
    borderRadius: (SIZE + 6) / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  slash: { width: SIZE, height: 2, transform: [{ rotate: '-45deg' }] },
  custom: {
    height: SIZE,
    borderRadius: Radii.pill,
    borderWidth: 2,
    paddingHorizontal: Space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  customText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  trailing: { flex: 1, marginLeft: Space.xs },
});
