/**
 * The one colour control of the editor: colour squares, the last own colours behind
 * a thin line, then "+" for any colour (colour field and hex code in a sheet).
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Plus } from '../../../icons';
import { Text, TextInput } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import { BottomSheet, Button, SheetModal } from '../../ui';
import { ColorPicker } from './ColorPicker';
import { normalizeHex, recentToShow } from './colorMath';
import type { SwatchColor } from '../editorOptions';

interface ColorPanelProps {
  /** Selected colour, or null for "none" (only with `allowNone`). */
  value: string | null;
  onSelect: (hex: string | null) => void;
  /** Colour squares in one row; the last own colours and "+" follow. */
  swatches: SwatchColor[];
  allowNone?: boolean;
  /** Side of a square: `Control.swatch` inside a `ToolRow`, `Control.swatchWide` on a row of its own. */
  size: number;
  /** Colours picked by hex or the picker, newest first. */
  recent: string[];
  onRemember: (hex: string) => void;
  /** Unique per panel, used for SVG gradient ids of the picker. */
  id: string;
  /** Control before the squares in the same row (e.g. a back chip). */
  leading?: React.ReactNode;
  /** How many own colours to show after the line (fewer where the row is narrow). */
  recentCount?: number;
}

const RECENT_SHOWN = 3;
const HEX_WIDTH = 118;
const RING = 2;
const RING_GAP = 2;

/**
 * Squares with `Radii.swatch`; the selected one gets an orange ring (`colors.selection`).
 * Own colours stay visible after a hairline, so a colour used before is one tap away.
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
  recentCount = RECENT_SHOWN,
}: ColorPanelProps) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const own = recentToShow(recent, swatches.map((c) => c.hex), recentCount);
  const same = (a: string | null, b: string | null) => (a ?? '').toUpperCase() === (b ?? '').toUpperCase();
  const known = value === null || swatches.some((c) => same(c.hex, value)) || own.some((c) => same(c, value));

  const square = (key: string, label: string, active: boolean, onPress: () => void, inner: React.ReactNode) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      hitSlop={Space.xxs}
      style={[styles.ring, { borderColor: active ? colors.selection : 'transparent', borderRadius: Radii.swatch + RING_GAP }]}
    >
      <View style={[styles.square, { width: size, height: size, borderColor: colors.handle }]}>{inner}</View>
    </Pressable>
  );
  const fill = (hex: string) => <View style={[styles.fill, { backgroundColor: hex }]} />;

  return (
    <View style={styles.row}>
      {leading}
      <View style={styles.squares}>
        {allowNone
          ? square('none', 'Aus', value === null, () => onSelect(null), (
              <View style={[styles.fill, styles.none, { backgroundColor: colors.control }]}>
                <View style={[styles.slash, { width: size * 1.4, backgroundColor: colors.textSecondary }]} />
              </View>
            ))
          : null}
        {swatches.map((c) => square(c.hex, c.label, same(c.hex, value), () => onSelect(c.hex), fill(c.hex)))}
        {own.length > 0 ? <View style={[styles.line, { height: size - Space.xs, backgroundColor: colors.handle }]} /> : null}
        {own.map((hex) => square(`own-${hex}`, `Farbe ${hex}`, same(hex, value), () => onSelect(hex), fill(hex)))}
        {square('plus', 'Eigene Farbe', !known, () => setPickerOpen(true), !known && value ? fill(value) : (
          <View style={[styles.fill, styles.plus, { backgroundColor: colors.sheet }]}>
            <Plus size={14} color={colors.textSecondary} weight="bold" />
          </View>
        ))}
      </View>

      <SheetModal visible={pickerOpen} onClose={() => setPickerOpen(false)}>
        <BottomSheet onDismiss={() => setPickerOpen(false)} style={styles.sheet}>
          <View style={styles.sheetHead}>
            <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>Eigene Farbe</Text>
            <View style={[styles.hex, { backgroundColor: colors.control }]}>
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
          </View>
          <ColorPicker
            id={`${id}-picker`}
            value={value && !known ? value : '#3D7BFF'}
            onChange={onSelect}
            onCommit={onRemember}
            recent={recent.slice(0, RECENT_SHOWN)}
          />
          <Button
            label="Fertig"
            onPress={() => {
              if (value && !known) onRemember(value);
              setPickerOpen(false);
            }}
          />
        </BottomSheet>
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  squares: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ring: { borderWidth: RING, padding: RING_GAP - 1 },
  square: { borderRadius: Radii.swatch, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  fill: { flex: 1 },
  none: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  slash: { height: 2, transform: [{ rotate: '-45deg' }] },
  plus: { alignItems: 'center', justifyContent: 'center' },
  line: { width: StyleSheet.hairlineWidth * 2, marginHorizontal: Space.xxs },
  sheet: { gap: Space.md },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.xl },
  hex: {
    width: HEX_WIDTH,
    height: Control.height,
    borderRadius: Radii.control,
    paddingHorizontal: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  hash: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  hexInput: { flex: 1, padding: 0, fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
