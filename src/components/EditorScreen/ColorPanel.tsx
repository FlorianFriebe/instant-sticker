import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BottomSheet, Button } from '../ui';
import { ColorPicker } from './ColorPicker';
import { normalizeHex } from './colorMath';
import { OWN_COLOR_HUES, type SwatchColor } from './editorOptions';

interface ColorPanelProps {
  /** Selected colour, or null for "none" (only with `allowNone`). */
  value: string | null;
  onSelect: (hex: string | null) => void;
  /** Dots in one row; the rainbow dot (own colour) always comes last. */
  swatches: SwatchColor[];
  allowNone?: boolean;
  /** Dot diameter. */
  size: number;
  /** Colours picked by hex or the picker, newest first (the panel shows three). */
  recent: string[];
  onRemember: (hex: string) => void;
  /** Unique per panel, used for SVG gradient ids. */
  id: string;
  /** Control before the dots in the same row (e.g. the "‹ 3 px" back chip). */
  leading?: React.ReactNode;
}

const RECENT_SHOWN = 3;

/** Pie slice of a circle of radius r around (r, r), from angle a0 to a1 (radians, 0 = top). */
function slice(r: number, a0: number, a1: number): string {
  const x = (a: number) => r + r * Math.sin(a);
  const y = (a: number) => r - r * Math.cos(a);
  return `M${r} ${r} L${x(a0)} ${y(a0)} A${r} ${r} 0 0 1 ${x(a1)} ${y(a1)} Z`;
}
const HEX_WIDTH = 118;
const HEX_HEIGHT = 32;
const RING = 3;

/**
 * The one colour control of the editor (frame, text, text outline): a row of
 * colour dots with a rainbow dot for any colour, then a small hex field and
 * the three last own colours.
 */
export function ColorPanel({
  value,
  onSelect,
  swatches,
  allowNone = false,
  size,
  recent,
  onRemember,
  id,
  leading,
}: ColorPanelProps) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const isPreset = value === null || swatches.some((c) => c.hex === value);

  const pick = (hex: string | null) => {
    setDraft(null);
    if (hex !== value) haptic('select');
    onSelect(hex);
  };

  const dot = (key: string, label: string, active: boolean, onPress: () => void, inner: React.ReactNode) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      hitSlop={Space.xs}
      style={[
        styles.dot,
        { width: size, height: size, borderRadius: size / 2, borderColor: active ? colors.accent : colors.line },
      ]}
    >
      {inner}
    </Pressable>
  );

  const fill = (hex: string) => <View style={[styles.fill, { backgroundColor: hex, borderRadius: size / 2 }]} />;
  const inner = size - 2 * RING;

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        {leading}
        <View style={styles.dots}>
          {allowNone
            ? dot('none', 'Aus', value === null, () => pick(null), (
                <View style={[styles.fill, styles.none, { backgroundColor: colors.segment, borderRadius: size / 2 }]}>
                  <View style={[styles.slash, { width: size, backgroundColor: colors.textSecondary }]} />
                </View>
              ))
            : null}
          {swatches.map((c) => dot(c.hex, c.label, value === c.hex, () => pick(c.hex), fill(c.hex)))}
          {dot('own', 'Eigene Farbe', !isPreset, () => setPickerOpen(true), (
            <Svg width={inner} height={inner}>
              {!isPreset && value ? (
                <Circle cx={inner / 2} cy={inner / 2} r={inner / 2} fill={value} />
              ) : (
                OWN_COLOR_HUES.map((hue, i) => (
                  <Path
                    key={hue}
                    d={slice(inner / 2, (i / OWN_COLOR_HUES.length) * 2 * Math.PI, ((i + 1) / OWN_COLOR_HUES.length) * 2 * Math.PI)}
                    fill={hue}
                  />
                ))
              )}
            </Svg>
          ))}
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.hex, { backgroundColor: colors.segment }]}>
          <Text style={[styles.hash, { color: colors.textSecondary }]}>#</Text>
          <TextInput
            value={draft ?? (value ?? '').replace('#', '')}
            placeholder="FFFFFF"
            placeholderTextColor={colors.textSecondary}
            onChangeText={(t) => {
              setDraft(t);
              const hex = normalizeHex(t);
              if (hex) onSelect(hex);
            }}
            onEndEditing={() => {
              const hex = normalizeHex(draft ?? '');
              setDraft(null);
              if (hex) onRemember(hex);
            }}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            accessibilityLabel="Hex-Farbcode"
            style={[styles.hexInput, { color: colors.textPrimary }]}
          />
        </View>
        {recent.length > 0 ? (
          <>
            <Text style={[styles.recentLabel, { color: colors.textSecondary }]}>Zuletzt</Text>
            {recent.slice(0, RECENT_SHOWN).map((c) => (
              <Pressable
                key={c}
                onPress={() => pick(c)}
                accessibilityRole="button"
                accessibilityLabel={`Farbe ${c}`}
                hitSlop={Space.xs}
                style={[
                  styles.recent,
                  { width: size - Space.xs, height: size - Space.xs, borderRadius: size, backgroundColor: c, borderColor: colors.line },
                ]}
              />
            ))}
          </>
        ) : null}
      </View>

      <Modal visible={pickerOpen} transparent animationType="fade" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: colors.backdrop }]} onPress={() => setPickerOpen(false)} />
        <BottomSheet onDismiss={() => setPickerOpen(false)} style={styles.sheet}>
          <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Eigene Farbe</Text>
          <ColorPicker
            id={`${id}-picker`}
            value={value && !isPreset ? value : '#3D7BFF'}
            onChange={onSelect}
            onCommit={onRemember}
            recent={recent.slice(0, RECENT_SHOWN)}
          />
          <Button
            label="Fertig"
            onPress={() => {
              if (value && !isPreset) onRemember(value);
              setPickerOpen(false);
            }}
          />
        </BottomSheet>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  dots: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dot: { borderWidth: RING, padding: 0, overflow: 'hidden' },
  fill: { flex: 1 },
  none: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  slash: { height: 2, transform: [{ rotate: '-45deg' }] },
  hex: {
    width: HEX_WIDTH,
    height: HEX_HEIGHT,
    borderRadius: Radii.md,
    paddingHorizontal: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  hash: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  hexInput: { flex: 1, padding: 0, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  recentLabel: { flex: 1, textAlign: 'right', fontFamily: Fonts.medium, fontSize: FontSize.xs },
  recent: { borderWidth: StyleSheet.hairlineWidth },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: Space.md },
  sheetTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.xl },
});
