import React, { useRef } from 'react';
import { type GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowCounterClockwise } from 'phosphor-react-native';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { FontSize, Fonts, Radii } from '../../theme';
import type { MemeTextBox, MemeTextItem, MemeTextLayout } from '../../types';
import type { Box } from './cropMath';
import {
  estimateTextLayout,
  isDistorted,
  moveTextBox,
  pinchTextBox,
  resizeTextBox,
  textLayoutSize,
  type TextBoxHandle,
} from './memeTextMath';
import { TextContent } from './TextContent';

interface MemeTextLayerProps {
  cropPx: Box;
  texts: MemeTextItem[];
  /** Native layouts by text id; missing ones are estimated. */
  layouts: Record<string, MemeTextLayout>;
  selectedId: string | null;
  /** Text mode: texts can be selected, moved, stretched and pinched. */
  editing: boolean;
  onSelect: (id: string) => void;
  /** Double tap: open the keyboard for this text. */
  onEdit: (id: string) => void;
  onChangeBox: (id: string, box: MemeTextBox) => void;
  /** "Entzerren": the text fills its box again without distortion. */
  onUnstretch: (id: string) => void;
}

const DOUBLE_TAP_MS = 300;
/** Movement (dp) below which a touch counts as a tap. */
const TAP_SLOP = 6;
/** Text outside the sticker: shown faintly in text mode, cut off in the sticker. */
const GHOST_OPACITY = 0.35;
const CORNER = 26;
const SIDE_LONG = 24;
const SIDE_SHORT = 8;
const UNSTRETCH = 30;

/**
 * All meme texts over the crop. The texts are drawn clipped to the crop (as the
 * sticker cuts them); in text mode the parts outside show faintly and each text
 * can be selected, moved, stretched with its handles and pinched with two fingers.
 */
export const MemeTextLayer: React.FC<MemeTextLayerProps> = ({
  cropPx,
  texts,
  layouts,
  selectedId,
  editing,
  onSelect,
  onEdit,
  onChangeBox,
  onUnstretch,
}) => {
  const aspect = cropPx.width / Math.max(1, cropPx.height);
  const frame = { left: cropPx.left, top: cropPx.top, width: cropPx.width, height: cropPx.height };
  const layoutOf = (item: MemeTextItem) =>
    layouts[item.id] ??
    estimateTextLayout(item.text, item.style.caps, { ...item.box, ...textLayoutSize(item) }, aspect);
  const content = texts.map((item) => (
    <TextContent key={item.id} item={item} layout={layoutOf(item)} cropW={cropPx.width} cropH={cropPx.height} />
  ));
  return (
    <>
      {editing ? (
        <View pointerEvents="none" style={[styles.layer, frame, { opacity: GHOST_OPACITY }]}>
          {content}
        </View>
      ) : null}
      <View pointerEvents="none" style={[styles.layer, styles.clip, frame]}>
        {content}
      </View>
      {editing ? (
        <View pointerEvents="box-none" style={[styles.layer, frame]}>
          {texts.map((item) => {
            const selected = item.id === selectedId;
            if (item.text.trim().length === 0 && !selected) return null;
            return (
              <DraggableText
                key={item.id}
                item={item}
                cropW={cropPx.width}
                cropH={cropPx.height}
                selected={selected}
                onSelect={() => onSelect(item.id)}
                onEdit={() => onEdit(item.id)}
                onChange={(box) => onChangeBox(item.id, box)}
                onUnstretch={() => onUnstretch(item.id)}
              />
            );
          })}
        </View>
      ) : null}
    </>
  );
};

interface DraggableTextProps {
  item: MemeTextItem;
  cropW: number;
  cropH: number;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onChange: (box: MemeTextBox) => void;
  onUnstretch: () => void;
}

interface DragStart {
  box: MemeTextBox;
  pageX: number;
  pageY: number;
  moved: boolean;
}

interface PinchStart {
  box: MemeTextBox;
  dist: number;
  midX: number;
  midY: number;
}

function twoFingers(e: GestureResponderEvent) {
  const t = e.nativeEvent.touches;
  if (!t || t.length < 2) return null;
  return {
    dist: Math.max(1, Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY)),
    midX: (t[0].pageX + t[1].pageX) / 2,
    midY: (t[0].pageY + t[1].pageY) / 2,
  };
}

/** Touch area, frame and handles of one text (the text itself is drawn by TextContent). */
const DraggableText: React.FC<DraggableTextProps> = ({
  item,
  cropW,
  cropH,
  selected,
  onSelect,
  onEdit,
  onChange,
  onUnstretch,
}) => {
  const { colors } = useTheme();
  const drag = useRef<DragStart | null>(null);
  const pinch = useRef<PinchStart | null>(null);
  const lastTap = useRef(0);
  // Handlers are recreated on every render, so `box` is always the current one.
  const { box } = item;

  const begin = (e: GestureResponderEvent) => {
    drag.current = { box: box, pageX: e.nativeEvent.pageX, pageY: e.nativeEvent.pageY, moved: false };
  };
  const delta = (e: GestureResponderEvent) => {
    const s = drag.current;
    if (!s) return null;
    const dx = e.nativeEvent.pageX - s.pageX;
    const dy = e.nativeEvent.pageY - s.pageY;
    if (Math.abs(dx) > TAP_SLOP || Math.abs(dy) > TAP_SLOP) s.moved = true;
    return { s, dx, dy };
  };
  const end = () => {
    drag.current = null;
    pinch.current = null;
  };

  const onBodyMove = (e: GestureResponderEvent) => {
    const two = twoFingers(e);
    if (two) {
      if (!pinch.current) {
        pinch.current = { box: box, ...two };
        if (drag.current) drag.current.moved = true;
        return;
      }
      const p = pinch.current;
      onChange(pinchTextBox(p.box, two.dist / p.dist, two.midX - p.midX, two.midY - p.midY, cropW, cropH));
      return;
    }
    if (pinch.current) {
      // Back to one finger: continue moving from here without a jump.
      pinch.current = null;
      begin(e);
      if (drag.current) drag.current.moved = true;
      return;
    }
    const d = delta(e);
    if (d && d.s.moved) onChange(moveTextBox(d.s.box, d.dx, d.dy, cropW, cropH));
  };

  const handle = (kind: TextBoxHandle, handleStyle: object, label: string) => (
    <View
      key={kind}
      accessibilityLabel={label}
      hitSlop={14}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={begin}
      onResponderMove={(e) => {
        const d = delta(e);
        if (d) onChange(resizeTextBox(d.s.box, kind, d.dx, d.dy, cropW, cropH));
      }}
      onResponderRelease={end}
      onResponderTerminate={end}
      style={handleStyle}
    />
  );

  const empty = item.text.trim().length === 0;
  const side = { backgroundColor: colors.accentOn, borderColor: colors.accent };

  return (
    <View
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        begin(e);
        if (!selected) {
          haptic('select');
          onSelect();
        }
      }}
      onResponderMove={onBodyMove}
      onResponderRelease={() => {
        const tapped = drag.current !== null && !drag.current.moved && !pinch.current;
        end();
        if (!tapped) return;
        const now = Date.now();
        if (now - lastTap.current < DOUBLE_TAP_MS) onEdit();
        lastTap.current = now;
      }}
      onResponderTerminate={end}
      style={[
        styles.box,
        {
          left: (box.x - box.w / 2) * cropW,
          top: (box.y - box.h / 2) * cropH,
          width: box.w * cropW,
          height: box.h * cropH,
          borderColor: selected ? colors.accent : 'transparent',
        },
      ]}
    >
      {empty ? (
        <View pointerEvents="none" style={styles.center}>
          <Text style={[styles.placeholder, { color: colors.accentOn }]}>Text</Text>
        </View>
      ) : null}
      {selected ? (
        <>
          {handle('left', [styles.sideV, styles.left, side], 'Breite links ändern')}
          {handle('right', [styles.sideV, styles.right, side], 'Breite rechts ändern')}
          {handle('top', [styles.sideH, styles.top, side], 'Höhe oben ändern')}
          {handle('bottom', [styles.sideH, styles.bottom, side], 'Höhe unten ändern')}
          {handle(
            'corner',
            [styles.corner, { backgroundColor: colors.accent, borderColor: colors.accentOn }],
            'Breite und Höhe ändern'
          )}
          {!empty && isDistorted(item) ? (
            <Pressable
              onPress={() => {
                haptic('tick');
                onUnstretch();
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Entzerren"
              style={[styles.unstretch, { backgroundColor: colors.accentOn, borderColor: colors.accent }]}
            >
              <ArrowCounterClockwise size={16} color={colors.accent} weight="bold" />
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  clip: { overflow: 'hidden' },
  box: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radii.sm,
  },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  placeholder: { fontFamily: Fonts.semibold, fontSize: FontSize.xl, opacity: 0.7 },
  sideV: {
    position: 'absolute',
    top: '50%',
    marginTop: -SIDE_LONG / 2,
    width: SIDE_SHORT,
    height: SIDE_LONG,
    borderRadius: SIDE_SHORT / 2,
    borderWidth: 2,
  },
  sideH: {
    position: 'absolute',
    left: '50%',
    marginLeft: -SIDE_LONG / 2,
    width: SIDE_LONG,
    height: SIDE_SHORT,
    borderRadius: SIDE_SHORT / 2,
    borderWidth: 2,
  },
  left: { left: -SIDE_SHORT / 2 - 1 },
  right: { right: -SIDE_SHORT / 2 - 1 },
  top: { top: -SIDE_SHORT / 2 - 1 },
  bottom: { bottom: -SIDE_SHORT / 2 - 1 },
  corner: {
    position: 'absolute',
    right: -CORNER / 2,
    bottom: -CORNER / 2,
    width: CORNER,
    height: CORNER,
    borderRadius: CORNER / 2,
    borderWidth: 2,
  },
  unstretch: {
    position: 'absolute',
    left: -UNSTRETCH / 2,
    top: -UNSTRETCH / 2,
    width: UNSTRETCH,
    height: UNSTRETCH,
    borderRadius: UNSTRETCH / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
