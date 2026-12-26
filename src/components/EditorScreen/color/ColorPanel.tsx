/**
 * The one colour control of the editor: the user's own colour squares (long press opens
 * the colour wheel for that square, kept in the app), then the pipette for a colour from the picture.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Eyedropper } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { isLightColor } from './colorMath';
import { Brand, Control, Radii, Space } from '../../../theme';
import { useControl } from '../../ui/controlSize';
import { ColorSheet } from './ColorSheet';
import { CornerIcon } from '../ToolIcons';
import { stopPipette, togglePipette, usePipetteOwner } from './pipette';
import { paletteLabel, usePalette } from './usePalette';
import type { SwatchColor } from '../editorOptions';

interface ColorPanelProps {
  /** Selected colour, or null for "none" (only with `allowNone`). */
  value: string | null;
  onSelect: (hex: string | null) => void;
  /** How many of the user's own colour squares the row shows (they are shared by all rows). */
  slots?: number;
  /** Optional image-derived colours before the editable palette slots. */
  suggestions?: string[];
  /** Fixed squares instead of the user's own (e.g. video backgrounds); these cannot be changed. */
  swatches?: SwatchColor[];
  allowNone?: boolean;
  /** Look of the "none" square: crossed out ("Aus", default) or a checkerboard ("Transparent"). */
  none?: 'off' | 'transparent';
  /** Side of a square: `Control.swatch` inside a `ToolRow`, `Control.swatchWide` on a row of its own. */
  size: number;
  /** Colours picked by hex, wheel or pipette, newest first (shown in the sheet). */
  recent: string[];
  onRemember: (hex: string) => void;
  /** Unique per panel: SVG gradient ids of the picker and who has the pipette. */
  id: string;
  /** Control before the squares in the same row (e.g. a back chip). */
  leading?: React.ReactNode;
  /** "Rand" square first (#316): the mean colour along the picture edge, chosen as its own value. */
  edge?: { hex: string; selected: boolean; onPress: () => void };
}

const RING = 2;
const RING_GAP = 2;
const FALLBACK_PICK = '#3D7BFF';

type Sheet = { kind: 'slot'; index: number } | null;

/**
 * Squares with `Radii.swatch`; the selected one gets an orange ring (`colors.selection`).
 * The pipette takes a colour from the picture on the canvas and then shows that colour;
 * any other colour goes onto a square by long press (colour wheel and hex in the sheet).
 */
export function ColorPanel({
  value,
  onSelect,
  slots,
  suggestions = [],
  swatches,
  allowNone = false,
  none = 'off',
  size: baseSize,
  recent,
  onRemember,
  id,
  leading,
  edge,
}: ColorPanelProps) {
  const { colors } = useTheme();
  // Tablets: the standard square sizes grow with the other controls.
  const c = useControl();
  const maxSize = baseSize === Control.swatch ? c.swatch : baseSize === Control.swatchWide ? c.swatchWide : baseSize;
  const [availableWidth, setAvailableWidth] = useState(0);
  const { palette, setSlot, reset, save } = usePalette();
  const [sheet, setSheet] = useState<Sheet>(null);
  const pipetteOn = usePipetteOwner() === id;
  const own = swatches === undefined;
  const list: SwatchColor[] = own
    ? palette.slice(0, slots ?? palette.length).map((hex, i) => ({ hex, label: paletteLabel(i, hex) }))
    : swatches;
  const squareCount = list.length + suggestions.length + (allowNone ? 1 : 0) + 1;
  const size = availableWidth > 0 ? Math.max(Space.xs, Math.min(maxSize, (availableWidth - 2 * Space.xxs - 2 * StyleSheet.hairlineWidth) / squareCount - 2 * (RING + RING_GAP - 1))) : maxSize;
  // Squares can be touched as high as the buttons next to them, up to the neighbouring rows.
  const reach = Math.max(Space.xxs, (c.height + c.rowGap - size) / 2 - RING - RING_GAP + 1);
  const same = (a: string | null, b: string | null) => (a ?? '').toUpperCase() === (b ?? '').toUpperCase();
  const known = value === null || edge?.selected === true || suggestions.some((hex) => same(hex, value)) || list.some((c) => same(c.hex, value));

  // The pipette belongs to this row: turn it off when the row goes away.
  useEffect(() => () => stopPipette(id), [id]);

  const square = (
    key: string,
    label: string,
    active: boolean,
    onPress: () => void,
    inner: React.ReactNode,
    onLongPress?: () => void
  ) => (
    <Pressable
      key={key}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={onLongPress ? 'Lange drücken, um die Farbe zu ändern' : undefined}
      accessibilityState={{ selected: active }}
      hitSlop={{ top: reach, bottom: reach, left: Space.xxs, right: Space.xxs }}
      style={[styles.ring, { borderColor: active ? colors.selection : 'transparent', borderRadius: Radii.swatch + RING_GAP }]}
    >
      <View style={[styles.square, { width: size, height: size, borderColor: colors.handle }]}>{inner}</View>
    </Pressable>
  );
  const fill = (hex: string) => <View style={[styles.fill, { backgroundColor: hex }]} />;
  const editSlot = (index: number) => {
    haptic('dragStart');
    stopPipette();
    setSheet({ kind: 'slot', index });
  };
  const slotIndex = sheet?.kind === 'slot' ? sheet.index : -1;
  const slotColor = palette[slotIndex] ?? FALLBACK_PICK;

  return (
    <View style={styles.row}>
      {leading}
      <View style={styles.squares} onLayout={(e) => setAvailableWidth(e.nativeEvent.layout.width)}>
        {allowNone
          ? square('none', none === 'transparent' ? 'Transparent' : 'Aus', value === null, () => onSelect(null), (
              none === 'transparent' ? (
                <View style={[styles.fill, styles.checker, { backgroundColor: colors.sheet }]}>
                  {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={[styles.cell, { backgroundColor: i === 0 || i === 3 ? colors.control : colors.sheet }]} />
                  ))}
                </View>
              ) : (
                <View style={[styles.fill, styles.center, { backgroundColor: colors.control }]}>
                  <View style={[styles.slash, { width: size * 1.4, backgroundColor: colors.textSecondary }]} />
                </View>
              )
            ))
          : null}
        {edge
          ? square('edge', 'Rand: mittlere Farbe der Bildkante', edge.selected, edge.onPress, (
              <View style={[styles.fill, styles.center, { backgroundColor: edge.hex }]}>
                <CornerIcon size={size * 0.6} color={isLightColor(edge.hex) ? Brand.anthracite : Brand.white} />
              </View>
            ))
          : null}
        {suggestions.map((hex) => square(`image-${hex}`, `Bildfarbe ${hex}`, same(hex, value), () => onSelect(hex), fill(hex)))}
        {list.map((c, i) =>
          square(
            `${i}-${c.hex}`,
            c.label,
            same(c.hex, value),
            () => onSelect(c.hex),
            fill(c.hex),
            own ? () => editSlot(i) : undefined
          )
        )}
        <View style={[styles.line, { height: size - Space.xs, backgroundColor: colors.handle }]} />
        {square(
          'pipette',
          'Pipette: Farbe aus dem Bild nehmen',
          pipetteOn || !known,
          () =>
            togglePipette(id, (hex) => {
              onSelect(hex);
              onRemember(hex);
            }),
          // A colour from the picture (not on a square) shows here, with the pipette on top.
          <View
            style={[
              styles.fill,
              styles.center,
              { backgroundColor: !known && value ? value : pipetteOn ? colors.controlOn : colors.control },
            ]}
          >
            <Eyedropper
              size={size * 0.6}
              color={!known && value ? isLightColor(value) ? Brand.anthracite : Brand.white : pipetteOn ? colors.controlOnText : colors.textPrimary}
              weight="bold"
            />
          </View>
        )}
      </View>

      <ColorSheet
        visible={sheet?.kind === 'slot'}
        title="Farbfeld ändern"
        value={slotColor}
        onChange={(hex) => {
          const wasSelected = same(palette[slotIndex] ?? null, value);
          setSlot(slotIndex, hex, false);
          if (wasSelected) onSelect(hex);
        }}
        onCommit={() => save()}
        onClose={() => setSheet(null)}
        onReset={() => {
          reset();
          setSheet(null);
        }}
        recent={recent}
        id={`${id}-slot`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  squares: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ring: { borderWidth: RING, padding: RING_GAP - 1 },
  square: { borderRadius: Radii.swatch, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  checker: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '50%', height: '50%' },
  slash: { height: 2, transform: [{ rotate: '-45deg' }] },
  line: { width: StyleSheet.hairlineWidth * 2, marginHorizontal: Space.xxs },
});
