/** Draws the editor's layers in paint order and lets users select, reorder, and open them. */
import { useId, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, useNativeGesture, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { Circle, DotsSixVertical, Plus, Scribble, Square, X } from '../../../icons';
import {
  glide,
  haptic,
  listLayout,
  measureRect,
  popIn,
  PressableScale,
  shrinkOut,
  type ViewHandle,
  type WindowRect,
} from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Elevation, Fonts, FontSize, LayerLayout, MemeFonts, Motion, Radii, Space } from '../../../theme';
import { Text } from '../../ui/Text';
import type { CanvasElement } from './elementList';

type Layer = CanvasElement;

interface ElementStripProps {
  elements: CanvasElement[];
  selectedId: string | null;
  onSelect: (el: CanvasElement) => void;
  onDeselect?: () => void;
  /** ✕ in the selected chip (#308): deletes at once (the editor offers "Rückgängig"). */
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
/** Every chip has the grip (#307); the selected one grows by the ✕ (#308). */
const chipWidth = (layer: Layer, selected: boolean) =>
  (layer.kind === 'text' ? LayerLayout.textChipWidth : LayerLayout.iconChipWidth) + (selected ? LayerLayout.deleteRoom : 0);

/** Spoken name of a chip. */
const layerName = (layer: Layer) =>
  layer.kind === 'text'
    ? `Text ${layer.num}: ${layer.label}`
    : layer.kind === 'emoji'
      ? `Sticker ${layer.label}`
      : layer.kind === 'line'
        ? `${layer.shape === 'circle' ? 'Kreis' : layer.shape === 'rect' ? 'Rechteck' : 'Linie'} ${layer.num}`
        : 'Bild-Sticker';

export function ElementStrip({
  elements, selectedId, onSelect, onDeselect, onRemove, onMenu, onReorder, onAdd, addLabel, emptyHint,
}: ElementStripProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const drag = useSharedValue<Drag>(idle);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const scroll = useNativeGesture({});
  const layers = elements;
  const widths = layers.map((l) => chipWidth(l, l.id === selectedId));
  return (
    <GestureDetector gesture={scroll}>
      <ScrollView
        horizontal
        style={styles.strip}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, { flexGrow: 1 }]}
        keyboardShouldPersistTaps="handled"
      >
        <LayoutAnimationConfig skipEntering>
          {layers.map((layer, index) => (
            <Animated.View
              key={layer.id}
              entering={reduceMotion ? undefined : popIn}
              exiting={reduceMotion ? undefined : shrinkOut}
              layout={reduceMotion ? undefined : listLayout}
              style={draggingId === layer.id ? styles.draggingSlot : undefined}
            >
              <LayerChip
                layer={layer}
                index={index}
                widths={widths}
                drag={drag}
                scroll={scroll}
                reduceMotion={Boolean(reduceMotion)}
                selected={layer.id === selectedId}
                onDragChange={setDraggingId}
                onSelect={onSelect}
                onRemove={onRemove}
                onMenu={onMenu}
                onReorder={onReorder}
              />
            </Animated.View>
          ))}
        </LayoutAnimationConfig>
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
        {onDeselect && selectedId && <PressableScale accessibilityLabel="Element abwählen" onPress={onDeselect} style={{ flexGrow: 1, alignSelf: "stretch" }} />}
        {emptyHint && elements.length === 0 ? (
          <Text numberOfLines={1} style={[styles.hint, { color: colors.textSecondary }]}>{emptyHint}</Text>
        ) : null}
      </ScrollView>
    </GestureDetector>
  );
}

interface LayerChipProps extends Pick<ElementStripProps, 'onSelect' | 'onRemove' | 'onMenu' | 'onReorder'> {
  layer: Layer;
  index: number;
  widths: number[];
  drag: SharedValue<Drag>;
  scroll: ReturnType<typeof useNativeGesture>;
  reduceMotion: boolean;
  selected: boolean;
  onDragChange: (id: string | null) => void;
}

function LayerChip({ layer, index, widths, drag, scroll, reduceMotion, selected, onDragChange, onSelect, onRemove, onMenu, onReorder }: LayerChipProps) {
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
      scheduleOnRN(onDragChange, id);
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
      scheduleOnRN(onDragChange, null);
      if (!canceled && to !== index) scheduleOnRN(onReorder, id, to);
    },
  });
  const width = chipWidth(layer, selected);
  const dragStyle = useAnimatedStyle(() => {
    const { from, to, dx } = drag.get();
    const active = from === index;
    const shift = from < 0 ? 0 : widths[from]! + LayerLayout.gap;
    const offset = index > from && index <= to ? -shift : index < from && index >= to ? shift : 0;
    return {
      width: reduceMotion ? width : glide(width),
      zIndex: active ? 2 : 0,
      boxShadow: active ? Elevation.layerLift : 'none',
      transform: [{ translateX: active ? dx : reduceMotion ? offset : glide(offset) }, { scale: active && !reduceMotion ? LayerLayout.dragScale : 1 }],
    };
  });

  const text = layer.kind === 'text';
  const label = layerName(layer);
  const surface = selected ? colors.card : colors.control;
  return (
    <GestureDetector gesture={dragGesture}>
      <Animated.View ref={anchor} collapsable={false} style={[styles.layer, dragStyle]}>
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
          style={[styles.chip, styles.layerChip, { backgroundColor: surface, borderColor: selected ? colors.selection : 'transparent' }]}
        >
          <DotsSixVertical size={13} color={colors.textSecondary} weight="bold" />
          {text ? (
            <>
              <Text style={[styles.number, { color: colors.textSecondary }]}>{layer.num}</Text>
              <LayerLabel label={layer.label} font={MemeFonts[layer.font ?? 'meme']} surface={surface} />
            </>
          ) : layer.kind === 'emoji' ? (
            <Text style={styles.emoji}>{layer.label}</Text>
          ) : layer.kind === 'line' ? (
            layer.shape === 'circle' ? <Circle size={18} color={layer.color} weight="bold" />
              : layer.shape === 'rect' ? <Square size={18} color={layer.color} weight="bold" />
                : <Scribble size={18} color={layer.color} weight="bold" />
          ) : (
            <Image source={{ uri: layer.uri }} style={styles.picture} resizeMode="contain" />
          )}
          {selected ? (
            <PressableScale
              onPress={() => onRemove(layer)}
              accessibilityLabel={`${label} löschen`}
              accessibilityRole="button"
              hitSlop={Space.xs}
              style={[styles.delete, { backgroundColor: colors.controlOn }]}
            >
              <X size={11} color={colors.controlOnText} weight="bold" />
            </PressableScale>
          ) : null}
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
  draggingSlot: { zIndex: 2 },
  layer: { borderRadius: Radii.control },
  chip: {
    height: Control.chipHeight, minWidth: Control.chipHeight, borderRadius: Radii.control,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center', flexDirection: 'row',
    borderColor: 'transparent',
  },
  layerChip: { justifyContent: 'flex-start', paddingLeft: Space.xxs, paddingRight: Space.xs, gap: LayerLayout.chipContentGap },
  number: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
  labelBox: { flex: 1, overflow: 'hidden' },
  label: { fontSize: FontSize.body },
  hiddenLabel: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
  fade: { position: 'absolute', right: 0, top: 0 },
  emoji: { fontSize: FontSize.xl },
  picture: { width: Space.xl, height: Space.xl, borderRadius: Radii.swatch },
  delete: {
    width: LayerLayout.deleteSize, height: LayerLayout.deleteSize, borderRadius: Radii.xs,
    alignItems: 'center', justifyContent: 'center', marginLeft: 'auto',
  },
  add: { borderStyle: 'dashed', borderWidth: 1.5 },
  hint: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
