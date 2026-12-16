/**
 * Strip of everything on the sticker, shown in Text, Stift and Sticker; it is also the layer list:
 * texts and stickers stand in drawing order (left = back, right = front) behind a tile for the
 * picture. Tap selects, the grip ⠿ inside a chip drags it to another place, a long press opens the
 * element menu. Pen lines follow at the end; the selected line has an × to delete it.
 */
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { Lock, Plus, Scribble, X } from '../../../icons';
import { PressableScale, type WindowRect } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import type { MemeFont } from '../../../types';
import { Text } from '../../ui/Text';
import type { CanvasElement } from './elementList';
import { elementName, LayerChip, type DragState, type LayerElement } from './ElementChip';
import { CHIP_GAP } from './stripDrag';

const isLayer = (el: CanvasElement): el is LayerElement => el.kind !== 'line';

interface ElementStripProps {
  elements: CanvasElement[];
  /** Selected text or emoji layer. */
  selectedId: string | null;
  /** Selected pen line. */
  selectedLine: number | null;
  onSelect: (el: CanvasElement) => void;
  /** × of the selected pen line. */
  onRemove: (el: CanvasElement) => void;
  /** Grip dragged: layer `id` goes to drawing place `to` (0 = back). */
  onReorder?: (id: string, to: number) => void;
  /** Long press on a text or sticker: the element menu, opened at the chip. */
  onMenu?: (el: CanvasElement, at: WindowRect | null) => void;
  /** Font of each text, so its chip shows the words in it. */
  fontOf?: (id: string) => MemeFont | undefined;
  /** "+" at the end (Text: a new text); none = no button. */
  onAdd?: () => void;
  addLabel?: string;
}

const LINE_ICON = 18;
const X_SIZE = 20;

export function ElementStrip({
  elements,
  selectedId,
  selectedLine,
  onSelect,
  onRemove,
  onReorder,
  onMenu,
  fontOf,
  addLabel,
  onAdd,
}: ElementStripProps) {
  const { colors } = useTheme();
  const layers = elements.filter(isLayer);
  const lines = elements.filter((el): el is Extract<CanvasElement, { kind: 'line' }> => el.kind === 'line');
  const empty = elements.length === 0;
  const [dragging, setDragging] = useState(false);
  const drag: DragState = {
    from: useSharedValue(-1),
    to: useSharedValue(-1),
    dx: useSharedValue(0),
    lefts: useSharedValue<number[]>([]),
    widths: useSharedValue<number[]>([]),
  };
  const boxes = useRef<{ x: number; width: number }[]>([]);
  const measured = (i: number, e: LayoutChangeEvent) => {
    boxes.current[i] = { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width };
    const list = boxes.current.slice(0, layers.length);
    drag.lefts.set(list.map((b) => b?.x ?? 0));
    drag.widths.set(list.map((b) => b?.width ?? 0));
  };

  return (
    <ScrollView
      horizontal
      // Only as tall as its chips: a ScrollView grows by default and took half the tab.
      style={styles.strip}
      scrollEnabled={!dragging}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {layers.length > 0 ? (
        <View
          accessible
          accessibilityLabel="Bild, unten fest"
          style={[styles.tile, { backgroundColor: colors.control }]}
        >
          <Lock size={14} color={colors.textSecondary} weight="bold" />
        </View>
      ) : null}
      <View style={styles.layers}>
        {layers.map((el, i) => (
          <LayerChip
            key={el.id}
            el={el}
            index={i}
            selected={el.id === selectedId}
            font={el.kind === 'text' ? fontOf?.(el.id) : undefined}
            drag={drag}
            onLayout={(e) => measured(i, e)}
            onSelect={() => onSelect(el)}
            onMenu={onMenu ? (at) => onMenu(el, at) : undefined}
            onDragging={setDragging}
            onDrop={(to) => {
              if (to !== i) onReorder?.(el.id, to);
            }}
          />
        ))}
      </View>
      {lines.map((el) => {
        const on = el.index === selectedLine;
        return (
          <PressableScale
            key={`line-${el.index}`}
            onPress={() => onSelect(el)}
            accessibilityRole="button"
            accessibilityLabel={elementName(el)}
            accessibilityState={{ selected: on }}
            style={[
              styles.lineChip,
              on ? styles.lineChipOn : null,
              { backgroundColor: on ? colors.sheet : colors.control, borderColor: on ? colors.selection : 'transparent' },
            ]}
          >
            <Scribble size={LINE_ICON} color={el.color} weight="bold" />
            {on ? (
              <PressableScale
                onPress={() => onRemove(el)}
                hitSlop={Space.sm}
                accessibilityRole="button"
                accessibilityLabel={`${elementName(el)} löschen`}
                style={[styles.x, { backgroundColor: colors.controlOn }]}
              >
                <X size={11} color={colors.controlOnText} weight="bold" />
              </PressableScale>
            ) : null}
          </PressableScale>
        );
      })}
      {onAdd ? (
        <PressableScale
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={addLabel ?? 'Hinzufügen'}
          style={[styles.lineChip, styles.add, empty ? styles.addWide : null, { borderColor: colors.handle }]}
        >
          <Plus size={16} color={colors.accent} weight="bold" />
          {empty && addLabel ? <Text style={[styles.addLabel, { color: colors.textPrimary }]}>{addLabel}</Text> : null}
        </PressableScale>
      ) : null}
      {empty && !onAdd ? <View style={styles.spacer} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, flexShrink: 0 },
  row: { gap: CHIP_GAP, alignItems: 'center' },
  layers: { flexDirection: 'row', gap: CHIP_GAP },
  tile: {
    width: Control.chipHeight,
    height: Control.chipHeight,
    borderRadius: Radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineChip: {
    height: Control.chipHeight,
    minWidth: Control.chipHeight,
    borderRadius: Radii.control,
    borderWidth: 2,
    paddingHorizontal: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  lineChipOn: { paddingRight: Space.xs },
  x: { width: X_SIZE, height: X_SIZE, borderRadius: Radii.xs, alignItems: 'center', justifyContent: 'center' },
  add: { borderStyle: 'dashed', borderWidth: 1.5, paddingHorizontal: 0 },
  addWide: { paddingHorizontal: Space.md },
  addLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  spacer: { height: Control.chipHeight },
});
