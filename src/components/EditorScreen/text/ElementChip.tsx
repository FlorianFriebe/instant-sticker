/**
 * One chip of the element strip for a text or sticker: fixed width, grip ⠿ to drag it to another
 * drawing place (the others step aside), long press for the element menu. Also the chip's face,
 * reused by the menu to show the lifted chip.
 */
import { useRef } from 'react';
import { Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { DotsSixVertical } from '../../../icons';
import { glide, haptic, measureRect, PressableScale, type ViewHandle, type WindowRect } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Elevation, Fonts, FontSize, MemeFonts, Radii, Space } from '../../../theme';
import type { MemeFont } from '../../../types';
import { Text } from '../../ui/Text';
import type { CanvasElement } from './elementList';
import { CHIP_GAP, dropIndex, labelOverflows, makeRoomShift, STICKER_CHIP_WIDTH, TEXT_CHIP_WIDTH } from './stripDrag';

/** A text, emoji sticker or picture: everything in the strip that has a place in the drawing order. */
export type LayerElement = Exclude<CanvasElement, { kind: 'line' }>;
const GRIP_ICON = 13;
/** A press that starts this close to a touch on the grip belongs to the grip. */
const GRIP_TOUCH_MS = 250;
/** How much a chip held by its grip grows. */
const LIFT_SCALE = 1.06;
/** Opacity steps of the fade at the end of a long label, from the inside out. */
const FADE_STEPS = [0.3, 0.55, 0.8, 1];

/** Accessible name of a chip. */
export function elementName(el: CanvasElement): string {
  if (el.kind === 'text') return `Text ${el.num}: ${el.label}`;
  if (el.kind === 'emoji') return `Sticker ${el.label}`;
  if (el.kind === 'image') return 'Bild-Sticker';
  return `Linie ${el.index + 1}`;
}

export interface DragState {
  from: SharedValue<number>;
  to: SharedValue<number>;
  dx: SharedValue<number>;
  lefts: SharedValue<number[]>;
  widths: SharedValue<number[]>;
}

interface LayerChipProps {
  el: LayerElement;
  index: number;
  selected: boolean;
  font?: MemeFont;
  drag: DragState;
  onLayout: (e: LayoutChangeEvent) => void;
  onSelect: () => void;
  onMenu?: (at: WindowRect | null) => void;
  onDragging: (on: boolean) => void;
  onDrop: (to: number) => void;
}

/** One text or sticker chip: fixed width, grip ⠿ to drag, long press for the menu. */
export function LayerChip({ el, index, selected, font, drag, onLayout, onSelect, onMenu, onDragging, onDrop }: LayerChipProps) {
  const { colors } = useTheme();
  const ref = useRef<ViewHandle>(null);
  const width = el.kind === 'text' ? TEXT_CHIP_WIDTH : STICKER_CHIP_WIDTH;
  // A touch that starts on the grip only drags: it must not also select, open the keyboard or the menu.
  const gripAt = useRef(0);
  const pressAt = useRef(0);
  const gripDown = () => {
    gripAt.current = Date.now();
  };
  const fromGrip = () => gripAt.current > 0 && Math.abs(pressAt.current - gripAt.current) < GRIP_TOUCH_MS;
  const press = () => {
    if (!fromGrip()) onSelect();
  };
  const tick = () => haptic('tick');
  const lift = () => {
    haptic('dragStart');
    onDragging(true);
  };
  const drop = (to: number) => {
    onDragging(false);
    onDrop(to);
  };

  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      scheduleOnRN(gripDown);
    },
    onActivate: () => {
      'worklet';
      drag.from.set(index);
      drag.to.set(index);
      drag.dx.set(0);
      scheduleOnRN(lift);
    },
    onUpdate: (e) => {
      'worklet';
      drag.dx.set(e.translationX);
      const to = dropIndex(drag.lefts.get(), drag.widths.get(), index, e.translationX);
      if (to !== drag.to.get()) {
        drag.to.set(to);
        scheduleOnRN(tick);
      }
    },
    onDeactivate: () => {
      'worklet';
      const to = drag.to.get();
      drag.from.set(-1);
      drag.to.set(-1);
      drag.dx.set(0);
      scheduleOnRN(drop, to);
    },
  });

  const moving = useAnimatedStyle(() => {
    const from = drag.from.get();
    if (from === index) {
      return { transform: [{ translateX: drag.dx.get() }, { scale: LIFT_SCALE }], zIndex: 2, boxShadow: Elevation.lifted };
    }
    const shift = makeRoomShift(index, from, drag.to.get(), drag.widths.get()[from] ?? 0, CHIP_GAP);
    return { transform: [{ translateX: from < 0 ? 0 : glide(shift) }, { scale: 1 }], zIndex: 0, boxShadow: 'none' };
  });

  const bg = selected ? colors.sheet : colors.control;
  const fade = el.kind === 'text' && labelOverflows(el.label, FontSize.body);
  return (
    <Animated.View ref={ref} collapsable={false} onLayout={onLayout} style={[styles.slot, { width }, moving]}>
      <PressableScale
        onPressIn={() => {
          pressAt.current = Date.now();
        }}
        onPress={press}
        onLongPress={
          onMenu
            ? () => {
                if (fromGrip()) return;
                haptic('dragStart');
                measureRect(ref.current, onMenu);
              }
            : undefined
        }
        accessibilityRole="button"
        accessibilityLabel={elementName(el)}
        accessibilityHint="Lange drücken für das Menü"
        accessibilityState={{ selected }}
        style={[styles.chip, { width, backgroundColor: bg, borderColor: selected ? colors.selection : 'transparent' }]}
      >
        <GestureDetector gesture={pan}>
          <View
            hitSlop={{ top: Space.sm, bottom: Space.sm, left: Space.sm, right: Space.xs }}
            accessibilityLabel={`${elementName(el)} verschieben`}
            style={styles.grip}
          >
            <DotsSixVertical size={GRIP_ICON} color={colors.textSecondary} weight="bold" />
          </View>
        </GestureDetector>
        <ChipFace el={el} font={font} />
        {fade ? <FadeEnd color={bg} /> : null}
      </PressableScale>
    </Animated.View>
  );
}

/** What a chip shows after its grip: number + words, the emoji, or the picture. */
export function ChipFace({ el, font }: { el: CanvasElement; font?: MemeFont }) {
  const { colors } = useTheme();
  if (el.kind === 'text') {
    return (
      <>
        <Text style={[styles.num, { color: colors.textSecondary }]}>{el.num}</Text>
        <Text numberOfLines={1} ellipsizeMode="clip" style={[styles.label, { color: colors.textPrimary, fontFamily: MemeFonts[font ?? 'meme'] }]}>
          {el.label}
        </Text>
      </>
    );
  }
  if (el.kind === 'emoji') return <Text style={styles.emoji}>{el.label}</Text>;
  if (el.kind === 'image') return <Image source={{ uri: el.uri }} style={styles.picture} resizeMode="contain" />;
  return null;
}

/** Soft end of a long label: the chip colour in a few steps, so the words fade instead of being cut. */
function FadeEnd({ color }: { color: string }) {
  return (
    <View pointerEvents="none" style={styles.fade}>
      {FADE_STEPS.map((o) => (
        <View key={o} style={[styles.fadeStep, { backgroundColor: color, opacity: o }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { height: Control.chipHeight, borderRadius: Radii.control },
  chip: {
    height: Control.chipHeight,
    borderRadius: Radii.control,
    borderWidth: 2,
    paddingLeft: Space.xxs,
    paddingRight: Space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xxs,
    overflow: 'hidden',
  },
  grip: { height: Control.chipHeight, justifyContent: 'center' },
  num: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
  label: { flex: 1, fontSize: FontSize.body },
  emoji: { fontSize: FontSize.xl },
  picture: { width: Control.chipHeight - Space.md, height: Control.chipHeight - Space.md, borderRadius: Radii.xs },
  fade: { position: 'absolute', right: 0, top: 0, bottom: 0, flexDirection: 'row' },
  fadeStep: { width: Space.xs, height: '100%' },
});
