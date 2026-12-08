/**
 * The one colour control of the editor: the user's own colour squares (long press
 * changes one, kept in the app), then the pipette and the colour wheel for any colour.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Eyedropper } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Radii, Space } from '../../../theme';
import { useControl } from '../../ui/controlSize';
import { ColorSheet } from './ColorSheet';
import { ColorWheelIcon } from './ColorWheelIcon';
import { stopPipette, togglePipette, usePipetteOwner } from './pipette';
import { paletteLabel, usePalette } from './usePalette';
import type { SwatchColor } from '../editorOptions';

interface ColorPanelProps {
  /** Selected colour, or null for "none" (only with `allowNone`). */
  value: string | null;
  onSelect: (hex: string | null) => void;
  /** How many of the user's own colour squares the row shows (they are shared by all rows). */
  slots?: number;
  /** Fixed squares instead of the user's own (e.g. video backgrounds); these cannot be changed. */
  swatches?: SwatchColor[];
  allowNone?: boolean;
  /** Side of a square: `Control.swatch` inside a `ToolRow`, `Control.swatchWide` on a row of its own. */
  size: number;
  /** Colours picked by hex, wheel or pipette, newest first (shown in the sheet). */
  recent: string[];
  onRemember: (hex: string) => void;
  /** Unique per panel: SVG gradient ids of the picker and who has the pipette. */
  id: string;
  /** Control before the squares in the same row (e.g. a back chip). */
  leading?: React.ReactNode;
}

const RING = 2;
const RING_GAP = 2;
const FALLBACK_PICK = '#3D7BFF';

type Sheet = { kind: 'pick' } | { kind: 'slot'; index: number } | null;

/**
 * Squares with `Radii.swatch`; the selected one gets an orange ring (`colors.selection`).
 * The pipette takes a colour from the picture on the canvas; the wheel opens any colour.
 */
export function ColorPanel({
  value,
  onSelect,
  slots,
  swatches,
  allowNone = false,
  size: baseSize,
  recent,
  onRemember,
  id,
  leading,
}: ColorPanelProps) {
  const { colors } = useTheme();
  // Tablets: the standard square sizes grow with the other controls.
  const c = useControl();
  const size = baseSize === Control.swatch ? c.swatch : baseSize === Control.swatchWide ? c.swatchWide : baseSize;
  const { palette, setSlot, reset, save } = usePalette();
  const [sheet, setSheet] = useState<Sheet>(null);
  const pipetteOn = usePipetteOwner() === id;
  const own = swatches === undefined;
  const list: SwatchColor[] = own
    ? palette.slice(0, slots ?? palette.length).map((hex, i) => ({ hex, label: paletteLabel(i, hex) }))
    : swatches;
  const same = (a: string | null, b: string | null) => (a ?? '').toUpperCase() === (b ?? '').toUpperCase();
  const known = value === null || list.some((c) => same(c.hex, value));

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
      hitSlop={Space.xxs}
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
      <View style={styles.squares}>
        {allowNone
          ? square('none', 'Aus', value === null, () => onSelect(null), (
              <View style={[styles.fill, styles.center, { backgroundColor: colors.control }]}>
                <View style={[styles.slash, { width: size * 1.4, backgroundColor: colors.textSecondary }]} />
              </View>
            ))
          : null}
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
          pipetteOn,
          () =>
            togglePipette(id, (hex) => {
              onSelect(hex);
              onRemember(hex);
            }),
          <View style={[styles.fill, styles.center, { backgroundColor: pipetteOn ? colors.controlOn : colors.control }]}>
            <Eyedropper size={size * 0.6} color={pipetteOn ? colors.controlOnText : colors.textPrimary} weight="bold" />
          </View>
        )}
        {square(
          'wheel',
          'Eigene Farbe',
          !known,
          () => {
            stopPipette();
            setSheet({ kind: 'pick' });
          },
          !known && value ? (
            fill(value)
          ) : (
            <View style={[styles.fill, styles.center, { backgroundColor: colors.sheet }]}>
              <ColorWheelIcon size={size} centre={colors.sheet} />
            </View>
          )
        )}
      </View>

      <ColorSheet
        visible={sheet?.kind === 'pick'}
        title="Eigene Farbe"
        value={value && !known ? value : FALLBACK_PICK}
        onChange={onSelect}
        onCommit={onRemember}
        onClose={() => setSheet(null)}
        recent={recent}
        id={id}
      />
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
  slash: { height: 2, transform: [{ rotate: '-45deg' }] },
  line: { width: StyleSheet.hairlineWidth * 2, marginHorizontal: Space.xxs },
});
