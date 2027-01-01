/**
 * Layer card (long press on a text, sticker or line chip): takes the place of the tools, in the same fixed
 * height, with every setting of the layer in a strict 6-column grid. No dialog, nothing is dimmed.
 */
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import {
  AlignBottomSimple, AlignCenterHorizontalSimple, AlignCenterVerticalSimple, AlignLeftSimple, AlignRightSimple,
  AlignTopSimple, Angle, ArrowClockwise, CaretLeft, CaretRight, Check, Copy, Eye, EyeSlash, FlipHorizontal,
  FlipVertical, Gauge, Scribble, Circle, Square, LinkSimple, LinkSimpleBreak, Lock, LockOpen, StackMinus, StackPlus, Trash, type Icon,
} from '../../../icons';
import { haptic, IconSwap } from '../../../motion';
import { useBackLayer } from '../../../navigation/useBackLayer';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, LayerLayout, MemeFonts, Radii } from '../../../theme';
import type { MemeTextBox, MemeTextItem } from '../../../types';
import { isRatioLocked, pinchTextBox } from '../../CropCanvas/memeTextMath';
import { EditorButton } from '../../ui';
import { ScrubField } from '../../ui/ScrubField';
import { Text } from '../../ui/Text';
import { ELEMENT_ANGLE_RULER, ELEMENT_POSITION_RULER, ELEMENT_SIZE_RULER, OPACITY_RULER } from '../editorOptions';
import { ScissorIcon } from '../ToolIcons';
import { alignLayer, turnLayer, type Alignment } from './elementTransformMath';
import { ALIGN_CYCLE, cellWidth, columnLeft, currentAlignment, nextAlignment, type AlignAxis } from './layerCardMath';

export type LayerFlags = Pick<MemeTextItem, 'hidden' | 'pinned' | 'opacity' | 'flipX' | 'flipY'>;

interface LayerCardProps {
  item: MemeTextItem;
  /** Place of the layer among texts and stickers (0-based) and how many there are. */
  index: number;
  count: number;
  onPrev: () => void;
  onNext: () => void;
  onDone: () => void;
  canCopy: boolean;
  onCopy: () => void;
  onDelete: () => void;
  isBack: boolean;
  isFront: boolean;
  onMove: (dir: -1 | 1) => void;
  onChange: (change: LayerFlags) => void;
  onChangeBox: (box: MemeTextBox) => void;
  onToggleRatio: () => void;
  onToggleClip: () => void;
  onBegin?: () => void;
  onEnd?: () => void;
  /** Width : height of the sticker area (for aligning a turned layer). */
  aspect: number;
}

const ICON = 16;
const ALIGN_ICONS: Record<Alignment, Icon> = {
  left: AlignLeftSimple, centerX: AlignCenterHorizontalSimple, right: AlignRightSimple,
  top: AlignTopSimple, centerY: AlignCenterVerticalSimple, bottom: AlignBottomSimple,
};
const ALIGN_LABEL: Record<AlignAxis, string> = { x: 'Waagrecht ausrichten', y: 'Senkrecht ausrichten' };
const percent = (v: number) => `${v} %`;
const degrees = (v: number) => `${v}°`;
const round = (value: number) => Math.round(value * 100) / 100;

export function LayerCard(props: LayerCardProps) {
  const { item, index, count, onDone, aspect } = props;
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  useBackLayer(true, onDone);
  const { box, pinned } = item;
  const locked = isRatioLocked(item);
  const gap = LayerLayout.gap;
  const cell = (span: number) => ({ width: cellWidth(width, span, gap) });
  const callbacks = { onBegin: props.onBegin, onEnd: props.onEnd };

  const button = (label: string, Glyph: Icon, onPress: () => void, opts: { disabled?: boolean; selected?: boolean; color?: string; swapKey?: string | boolean } = {}) => (
    <EditorButton key={label} square accessibilityLabel={label} onPress={onPress} disabled={opts.disabled}
      selected={opts.selected} style={[styles.button, cell(1)]}
      icon={(c) => {
        const glyph = <Glyph size={ICON} color={opts.color ?? c} weight={opts.selected ? 'fill' : 'bold'} />;
        return opts.swapKey !== undefined ? <IconSwap iconKey={opts.swapKey} effect="spin">{glyph}</IconSwap> : glyph;
      }} />
  );
  const change = (field: 'x' | 'y' | 'w' | 'h' | 'r', value: number) => {
    if ((field === 'w' || field === 'h') && locked) {
      const { w, h } = pinchTextBox(box, value / 100 / box[field], 0, 0, 1, 1);
      props.onChangeBox({ ...box, w, h });
    } else {
      props.onChangeBox({ ...box, [field]: field === 'r' ? value : value / 100 });
    }
  };
  const alignButton = (axis: AlignAxis) => {
    const now = currentAlignment(box, axis, aspect);
    const Glyph = ALIGN_ICONS[now ?? ALIGN_CYCLE[axis][0]!];
    return (
      <EditorButton key={axis} square
        accessibilityLabel={`${ALIGN_LABEL[axis]}, ${now ? `Stufe ${ALIGN_CYCLE[axis].indexOf(now) + 1} von 3` : 'nicht ausgerichtet'}`}
        disabled={pinned} style={[styles.button, cell(1)]}
        onPress={() => {
          haptic('snap');
          props.onChangeBox(alignLayer(box, nextAlignment(now, axis), aspect));
        }}
        icon={(c) => (
          <View style={styles.alignIcon}>
            <Glyph size={ICON} color={c} weight="bold" />
            <View style={styles.dots}>
              {ALIGN_CYCLE[axis].map((a) => (
                <View key={a} style={[styles.dot, { backgroundColor: a === now ? colors.accent : colors.handle }]} />
              ))}
            </View>
          </View>
        )} />
    );
  };
  const field = (span: number, node: React.ReactNode) => <View style={[styles.field, cell(span)]}>{node}</View>;
  const Chain = locked ? LinkSimple : LinkSimpleBreak;
  const seam = columnLeft(width, 2, gap) - gap / 2;

  return (
    <View style={styles.card} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} testID="layer-card">
      <View style={styles.row}>
        <EditorButton square accessibilityLabel="Vorige Ebene" disabled={index <= 0} onPress={props.onPrev}
          style={[styles.head, cell(1)]} icon={(c) => <CaretLeft size={ICON} color={c} weight="bold" />} />
        <View style={[styles.current, cell(3), { borderColor: colors.selection, backgroundColor: colors.card }]}
          accessible accessibilityLabel={`Ebene ${index + 1} von ${count}`}>
          {item.image ? (
            <Image source={{ uri: item.image }} resizeMode="contain" style={styles.thumb} />
          ) : item.line ? (
            item.line.shape === 'circle' ? <Circle size={ICON} color={item.line.color} weight="bold" />
              : item.line.shape === 'rect' ? <Square size={ICON} color={item.line.color} weight="bold" />
                : <Scribble size={ICON} color={item.line.color} weight="bold" />
          ) : (
            <Text numberOfLines={1} style={[styles.name, { color: colors.textPrimary, fontFamily: MemeFonts[item.style.font] }]}>
              {item.text.trim() || 'Text'}
            </Text>
          )}
          <Text style={[styles.count, { color: colors.textSecondary }]}>{`${index + 1} von ${count}`}</Text>
        </View>
        <EditorButton square accessibilityLabel="Nächste Ebene" disabled={index >= count - 1} onPress={props.onNext}
          style={[styles.head, cell(1)]} icon={(c) => <CaretRight size={ICON} color={c} weight="bold" />} />
        <EditorButton square accessibilityLabel="Fertig" onPress={onDone}
          style={[styles.head, cell(1), { backgroundColor: colors.controlOn }]}
          icon={() => <Check size={ICON} color={colors.controlOnText} weight="bold" />} />
      </View>

      <View style={styles.row}>
        {button('Kopie', Copy, props.onCopy, { disabled: !props.canCopy })}
        {button('Ausblenden', item.hidden ? EyeSlash : Eye, () => props.onChange({ hidden: !item.hidden }), { selected: item.hidden === true, swapKey: item.hidden === true })}
        {button('Sperren', pinned ? Lock : LockOpen, () => props.onChange({ pinned: !pinned }), { selected: pinned === true, swapKey: pinned === true })}
        {button('Nach hinten', StackMinus, () => props.onMove(-1), { disabled: props.isBack })}
        {button('Nach vorn', StackPlus, () => props.onMove(1), { disabled: props.isFront })}
        {button('Löschen', Trash, props.onDelete, { color: colors.danger })}
      </View>

      <View style={styles.row}>
        {alignButton('x')}
        {alignButton('y')}
        {button('90° drehen', ArrowClockwise, () => props.onChangeBox(turnLayer(box)), { disabled: pinned })}
        {button('Waagrecht spiegeln', FlipHorizontal, () => props.onChange({ flipX: !item.flipX }), { disabled: pinned, selected: item.flipX === true })}
        {button('Senkrecht spiegeln', FlipVertical, () => props.onChange({ flipY: !item.flipY }), { disabled: pinned, selected: item.flipY === true })}
        <EditorButton square accessibilityLabel="Am Bildrand abschneiden" role="switch" selected={item.clip === true}
          onPress={props.onToggleClip} style={[styles.button, cell(1), item.clip ? { backgroundColor: colors.accentSurface } : null]}
          icon={(c) => (
            <IconSwap iconKey={item.clip === true} effect="pop">
              <ScissorIcon size={ICON} color={item.clip ? colors.selection : c} />
            </IconSwap>
          )} />
      </View>

      <View style={styles.row}>
        {field(2, <ScrubField {...ELEMENT_POSITION_RULER} {...callbacks} prefix="X" label="Horizontale Position" disabled={pinned}
          value={round(box.x * 100)} format={percent} onChange={(v) => change('x', v)} />)}
        {field(2, <ScrubField {...ELEMENT_POSITION_RULER} {...callbacks} prefix="Y" label="Vertikale Position" disabled={pinned}
          value={round(box.y * 100)} format={percent} onChange={(v) => change('y', v)} />)}
        {/* Double tap resets to 0°: "Gerade" needs no button of its own. */}
        {field(2, <ScrubField {...ELEMENT_ANGLE_RULER} {...callbacks} resetValue={0} prefix={<Angle size={14} color={colors.textSecondary} weight="bold" />}
          label="Winkel" disabled={pinned} value={round(box.r ?? 0)} format={degrees} onChange={(v) => change('r', v)} />)}
      </View>

      <View style={styles.row}>
        {field(2, <ScrubField {...ELEMENT_SIZE_RULER} {...callbacks} prefix="B" label="Breite" disabled={pinned}
          value={round(box.w * 100)} format={percent} resetValue={(item.stretch?.w ?? box.w) * 100} onChange={(v) => change('w', v)} />)}
        {field(2, <ScrubField {...ELEMENT_SIZE_RULER} {...callbacks} prefix="H" label="Höhe" disabled={pinned}
          value={round(box.h * 100)} format={percent} resetValue={(item.stretch?.h ?? box.h) * 100} onChange={(v) => change('h', v)} />)}
        {field(2, <ScrubField {...OPACITY_RULER} {...callbacks} resetValue={OPACITY_RULER.reset} prefix={<Gauge size={14} color={colors.textSecondary} weight="bold" />}
          label="Deckkraft" value={round((item.opacity ?? 1) * 100)} format={percent} onChange={(v) => props.onChange({ opacity: v / 100 })} />)}
        {/* Round chain on the seam between B and H. */}
        <Pressable accessibilityRole="switch" accessibilityLabel="Seitenverhältnis halten" accessibilityState={{ checked: locked, disabled: pinned }}
          disabled={pinned} onPress={props.onToggleRatio} hitSlop={10}
          style={[styles.chain, { left: seam - LayerLayout.chainSize / 2, borderColor: colors.card, backgroundColor: locked ? colors.selection : colors.control, opacity: pinned ? 0.4 : 1 }]}>
          <IconSwap iconKey={locked} effect="spin">
            <Chain size={12} weight="bold" color={locked ? colors.controlOnText : colors.textSecondary} />
          </IconSwap>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, paddingTop: LayerLayout.cardTop, gap: Control.rowGap },
  row: { flexDirection: 'row', gap: LayerLayout.gap, alignItems: 'center' },
  button: { flexGrow: 0, flexShrink: 0, paddingHorizontal: 0 },
  head: { flexGrow: 0, flexShrink: 0, paddingHorizontal: 0, height: Control.chipHeight },
  current: {
    height: Control.chipHeight, borderWidth: 2, borderRadius: Radii.control, flexDirection: 'row', alignItems: 'center',
    gap: LayerLayout.chipContentGap, paddingHorizontal: LayerLayout.gap, overflow: 'hidden',
  },
  name: { flex: 1, fontSize: FontSize.lg },
  count: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  thumb: { width: LayerLayout.thumb, height: LayerLayout.thumb },
  field: { flexDirection: 'row' },
  alignIcon: { alignItems: 'center', gap: LayerLayout.dotGap },
  dots: { flexDirection: 'row', gap: LayerLayout.dotGap },
  dot: { width: LayerLayout.dot, height: LayerLayout.dot, borderRadius: LayerLayout.dot / 2 },
  chain: {
    position: 'absolute', width: LayerLayout.chainSize, height: LayerLayout.chainSize, borderRadius: LayerLayout.chainSize / 2,
    borderWidth: LayerLayout.chainBorder, alignItems: 'center', justifyContent: 'center',
  },
});
