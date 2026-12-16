/** Draws the editor's layers in paint order and lets users select, reorder, and open them. */
import { useId, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, useNativeGesture, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { DotsSixVertical, Plus, Scribble, X } from '../../../icons';
import { glide, haptic, measureRect, PressableScale, type ViewHandle, type WindowRect } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Elevation, Fonts, FontSize, LayerLayout, MemeFonts, Motion, Radii, Space } from '../../../theme';
import { Text } from '../../ui/Text';
import type { CanvasElement } from './elementList';

type Layer = Exclude<CanvasElement, { kind: 'line' }>;

interface ElementStripProps {
  elements: CanvasElement[];
  selectedId: string | null;
  selectedLine: number | null;
  onSelect: (el: CanvasElement) => void;
  onRemove: (el: CanvasElement) => void;
  onMenu: (el: Layer, anchor: WindowRect | null) => void;
  onReorder: (id: string, index: number) => void;
  onAdd?: () => void;
  addLabel?: string;
  /** Grey hint beside the + while nothing is on the sticker yet (#272). */
  emptyHint?: string;
}

interface Drag {
  from: number;
  to: number;
  dx: number;
}

const idle: Drag = { from: -1, to: -1, dx: 0 };
const chipWidth = (layer: Layer) => layer.kind === 'text' ? LayerLayout.textChipWidth : Control.chipHeight;

export function ElementStrip({
  elements, selectedId, selectedLine, onSelect, onRemove, onMenu, onReorder, onAdd, addLabel, emptyHint,
}: ElementStripProps) {
  const { colors } = useTheme();
  const drag = useSharedValue<Drag>(idle);
  const scroll = useNativeGesture({});
  const layers = elements.filter((el): el is Layer => el.kind !== 'line');
  const widths = layers.map(chipWidth);
  return (
    <GestureDetector gesture={scroll}>
      <ScrollView
        horizontal
        style={styles.strip}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        keyboardShouldPersistTaps="handled"
      >
        {layers.map((layer, index) => (
          <LayerChip
            key={layer.id}
            layer={layer}
            index={index}
            widths={widths}
            drag={drag}
            scroll={scroll}
            selected={layer.id === selectedId}
            onSelect={onSelect}
            onMenu={onMenu}
            onReorder={onReorder}
          />
        ))}
        {elements.map((el) => {
          if (el.kind !== 'line') return null;
          const selected = el.index === selectedLine;
          const label = `Linie ${el.index + 1}`;
          return (
            <PressableScale
              key={el.index}
              accessibilityLabel={label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(el)}
              style={[styles.chip, styles.line, { backgroundColor: selected ? colors.card : colors.control, borderColor: selected ? colors.selection : 'transparent' }]}
            >
              <Scribble size={18} color={el.color} weight="bold" />
              {selected ? (
                <PressableScale
                  onPress={() => onRemove(el)}
                  accessibilityLabel={`${label} löschen`}
                  accessibilityRole="button"
                  style={[styles.deleteLine, { backgroundColor: colors.controlOn }]}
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
            style={[styles.chip, styles.add, { borderColor: colors.handle }]}
          >
            <Plus size={16} color={colors.accent} weight="bold" />
          </PressableScale>
        ) : null}
        {emptyHint && elements.length === 0 ? (
          <Text numberOfLines={1} style={[styles.hint, { color: colors.textSecondary }]}>{emptyHint}</Text>
        ) : null}
      </ScrollView>
    </GestureDetector>
  );
}

interface LayerChipProps extends Pick<ElementStripProps, 'onSelect' | 'onMenu' | 'onReorder'> {
  layer: Layer;
  index: number;
  widths: number[];
  drag: SharedValue<Drag>;
  scroll: ReturnType<typeof useNativeGesture>;
  selected: boolean;
}

function LayerChip({ layer, index, widths, drag, scroll, selected, onSelect, onMenu, onReorder }: LayerChipProps) {
  const { colors } = useTheme();
  const anchor = useRef<ViewHandle>(null);
  const { id } = layer;
  const openMenu = () => {
    haptic('dragStart');
    measureRect(anchor.current, (rect) => onMenu(layer, rect));
  };
  const dragGesture = usePanGesture({
    block: scroll,
    hitSlop: { left: 0, width: Control.chipHeight },
    activeOffsetX: [-Motion.swipeActivate / 2, Motion.swipeActivate / 2],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: () => {
      drag.set({ from: index, to: index, dx: 0 });
      scheduleOnRN(haptic, 'dragStart');
    },
    onUpdate: ({ translationX: dx }) => {
      const current = drag.get();
      const direction = dx < 0 ? -1 : 1;
      let to = index;
      let distance = 0;
      for (let next = index + direction; next >= 0 && next < widths.length; next += direction) {
        const width = widths[next]!;
        if (Math.abs(dx) < distance + LayerLayout.gap + width / 2) break;
        to = next;
        distance += width + LayerLayout.gap;
      }
      if (current.to !== to) scheduleOnRN(haptic, 'tick');
      drag.set({ from: index, to, dx });
    },
    onDeactivate: ({ canceled }) => {
      const { to } = drag.get();
      drag.set(idle);
      if (!canceled && to !== index) scheduleOnRN(onReorder, id, to);
    },
  });
  const dragStyle = useAnimatedStyle(() => {
    const { from, to, dx } = drag.get();
    const active = from === index;
    const shift = from < 0 ? 0 : widths[from]! + LayerLayout.gap;
    const offset = index > from && index <= to ? -shift : index < from && index >= to ? shift : 0;
    return {
      zIndex: active ? 2 : 0,
      boxShadow: active ? Elevation.layerLift : 'none',
      transform: [{ translateX: active ? dx : glide(offset) }, { scale: active ? LayerLayout.dragScale : 1 }],
    };
  });

  const text = layer.kind === 'text';
  const label = text ? `Text ${layer.num}: ${layer.label}` : layer.kind === 'emoji' ? `Sticker ${layer.label}` : 'Bild-Sticker';
  const surface = selected ? colors.card : colors.control;
  return (
    <GestureDetector gesture={dragGesture}>
      <Animated.View ref={anchor} collapsable={false} style={[styles.layer, { width: chipWidth(layer) }, dragStyle]}>
        <PressableScale
          accessibilityLabel={label}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityActions={[
            { name: 'menu', label: 'Ebenenmenü öffnen' },
            ...(index > 0 ? [{ name: 'backward', label: 'Nach hinten' }] : []),
            ...(index < widths.length - 1 ? [{ name: 'forward', label: 'Nach vorn' }] : []),
          ]}
          onAccessibilityAction={({ nativeEvent: { actionName } }) => {
            if (actionName === 'menu') openMenu();
            if (actionName === 'backward') onReorder(id, index - 1);
            if (actionName === 'forward') onReorder(id, index + 1);
          }}
          onPress={() => onSelect(layer)}
          onLongPress={openMenu}
          style={[styles.chip, text && styles.textChip, { backgroundColor: surface, borderColor: selected ? colors.selection : 'transparent' }]}
        >
          {text ? (
            <>
              <DotsSixVertical size={13} color={colors.textSecondary} weight="bold" />
              <Text style={[styles.number, { color: colors.textSecondary }]}>{layer.num}</Text>
              <LayerLabel label={layer.label} font={MemeFonts[layer.font ?? 'meme']} surface={surface} />
            </>
          ) : layer.kind === 'emoji' ? (
            <Text style={styles.emoji}>{layer.label}</Text>
          ) : (
            <Image source={{ uri: layer.uri }} style={styles.picture} resizeMode="contain" />
          )}
        </PressableScale>
      </Animated.View>
    </GestureDetector>
  );
}

function LayerLabel({ label, font, surface }: { label: string; font: string; surface: string }) {
  const { colors } = useTheme();
  const [long, setLong] = useState(false);
  const gradient = `chip-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={styles.labelBox} pointerEvents="none">
      <Text
        accessible={false}
        style={[styles.label, styles.hiddenLabel, { fontFamily: font }]}
        onTextLayout={({ nativeEvent: { lines } }) => setLong(lines.length > 1)}
      >
        {label}
      </Text>
      <Text numberOfLines={1} ellipsizeMode="clip" style={[styles.label, { fontFamily: font, color: colors.textPrimary }]}>
        {label}
      </Text>
      {long ? (
        <Svg testID="layer-label-fade" width="35%" height="100%" style={styles.fade}>
          <Defs>
            <LinearGradient id={gradient} x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0" stopColor={surface} stopOpacity={0} />
              <Stop offset="1" stopColor={surface} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradient})`} />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, flexShrink: 0, height: LayerLayout.stripHeight },
  row: { gap: LayerLayout.gap, alignItems: 'center', paddingHorizontal: Space.lg },
  layer: { borderRadius: Radii.control },
  chip: {
    height: Control.chipHeight, minWidth: Control.chipHeight, borderRadius: Radii.control,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center', flexDirection: 'row',
    borderColor: 'transparent',
  },
  textChip: { justifyContent: 'flex-start', paddingLeft: Space.xxs, paddingRight: LayerLayout.gap, gap: LayerLayout.chipContentGap },
  number: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
  labelBox: { flex: 1, overflow: 'hidden' },
  label: { fontSize: FontSize.body },
  hiddenLabel: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
  fade: { position: 'absolute', right: 0, top: 0 },
  emoji: { fontSize: FontSize.xl },
  picture: { width: Space.xl, height: Space.xl, borderRadius: Radii.swatch },
  line: { paddingHorizontal: Space.sm, gap: Space.xs },
  deleteLine: { width: 20, height: 20, borderRadius: Radii.xs, alignItems: 'center', justifyContent: 'center' },
  add: { borderStyle: 'dashed', borderWidth: 1.5 },
  hint: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
