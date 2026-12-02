import React, { useRef, useState } from 'react';
import { type GestureResponderEvent, Image, StyleSheet, Text, type TextStyle, View } from 'react-native';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Colors, FontSize, Fonts, MemeFonts, Radii } from '../../theme';
import type { MemeTextBox, MemeTextItem, MemeTextLayout, MemeTextStyle, OutlineWidth } from '../../types';
import type { Box } from './cropMath';
import {
  estimateTextLayout,
  moveTextBox,
  resizeTextBox,
  TEXT_LINE_HEIGHT,
  type TextBoxHandle,
} from './memeTextMath';

interface MemeTextLayerProps {
  cropPx: Box;
  texts: MemeTextItem[];
  /** Native layouts by text id; missing ones are estimated. */
  layouts: Record<string, MemeTextLayout>;
  selectedId: string | null;
  /** Text mode: texts can be selected, moved and resized. */
  editing: boolean;
  onSelect: (id: string) => void;
  /** Double tap: open the keyboard for this text. */
  onEdit: (id: string) => void;
  onChangeBox: (id: string, box: MemeTextBox) => void;
}

/** Outline width relative to the text size, as MemeTextStyle.outlineRatioFor in Kotlin. */
const OUTLINE_RATIO: Record<OutlineWidth, number> = { none: 0, thin: 0.08, medium: 0.12, thick: 0.16 };
const DOUBLE_TAP_MS = 300;
/** Movement (dp) below which a touch counts as a tap. */
const TAP_SLOP = 6;
const CORNER = 26;
const SIDE_LONG = 24;
const SIDE_SHORT = 8;

/**
 * Fallback look until the native picture arrives (and off Android). No
 * fontWeight / fontStyle: with those React Native drops the custom font.
 */
function previewTextStyle(style: MemeTextStyle, fontSize: number): TextStyle {
  const outline = OUTLINE_RATIO[style.outlineWidth] * fontSize;
  return {
    fontSize,
    lineHeight: fontSize * TEXT_LINE_HEIGHT,
    fontFamily: MemeFonts[style.font],
    color: style.color,
    textDecorationLine:
      style.underline && style.strike
        ? 'underline line-through'
        : style.underline
        ? 'underline'
        : style.strike
        ? 'line-through'
        : 'none',
    textShadowColor: outline > 0 ? style.outlineColor : 'transparent',
    textShadowRadius: Math.max(outline > 0 ? 1 : 0, outline * 0.6),
  };
}

/** All meme texts over the crop; in text mode each can be selected, moved and resized. */
export const MemeTextLayer: React.FC<MemeTextLayerProps> = ({
  cropPx,
  texts,
  layouts,
  selectedId,
  editing,
  onSelect,
  onEdit,
  onChangeBox,
}) => {
  const aspect = cropPx.width / Math.max(1, cropPx.height);
  return (
    <View
      pointerEvents={editing ? 'box-none' : 'none'}
      style={[
        styles.layer,
        { left: cropPx.left, top: cropPx.top, width: cropPx.width, height: cropPx.height },
      ]}
    >
      {texts.map((item) => {
        const selected = editing && item.id === selectedId;
        if (item.text.trim().length === 0 && !selected) return null;
        return (
          <DraggableText
            key={item.id}
            item={item}
            layout={
              layouts[item.id] ?? estimateTextLayout(item.text, item.style.caps, item.box, aspect)
            }
            cropW={cropPx.width}
            cropH={cropPx.height}
            editing={editing}
            selected={selected}
            onSelect={() => onSelect(item.id)}
            onEdit={() => onEdit(item.id)}
            onChange={(box) => onChangeBox(item.id, box)}
          />
        );
      })}
    </View>
  );
};

interface DraggableTextProps {
  item: MemeTextItem;
  layout: MemeTextLayout;
  cropW: number;
  cropH: number;
  editing: boolean;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onChange: (box: MemeTextBox) => void;
}

interface DragStart {
  box: MemeTextBox;
  pageX: number;
  pageY: number;
  moved: boolean;
}

const DraggableText: React.FC<DraggableTextProps> = ({
  item,
  layout,
  cropW,
  cropH,
  editing,
  selected,
  onSelect,
  onEdit,
  onChange,
}) => {
  const { colors } = useTheme();
  const drag = useRef<DragStart | null>(null);
  const lastTap = useRef(0);
  const { box, style } = item;

  const begin = (e: GestureResponderEvent) => {
    drag.current = { box, pageX: e.nativeEvent.pageX, pageY: e.nativeEvent.pageY, moved: false };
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

  const fontSize = layout.fontRatio * cropW;
  const empty = item.text.trim().length === 0;
  const side = { backgroundColor: colors.accentOn, borderColor: colors.accent };

  return (
    <View
      onStartShouldSetResponder={() => editing}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        begin(e);
        if (!selected) {
          haptic('select');
          onSelect();
        }
      }}
      onResponderMove={(e) => {
        const d = delta(e);
        if (d && d.s.moved) onChange(moveTextBox(d.s.box, d.dx, d.dy, cropW, cropH));
      }}
      onResponderRelease={() => {
        const tapped = drag.current !== null && !drag.current.moved;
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
      <View pointerEvents="none" style={styles.lines}>
        {empty ? (
          <Text style={[styles.placeholder, { color: colors.accentOn }]}>Text</Text>
        ) : layout.image ? null : (
          layout.lines.map((line, i) => (
            <Text key={i} numberOfLines={1} style={[styles.line, previewTextStyle(style, fontSize)]}>
              {line.length > 0 ? line : ' '}
            </Text>
          ))
        )}
      </View>
      {!empty && layout.image ? (
        <TextPicture layout={layout} box={box} cropW={cropW} cropH={cropH} />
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
        </>
      ) : null}
    </View>
  );
};

interface TextPictureProps {
  layout: MemeTextLayout;
  box: MemeTextBox;
  cropW: number;
  cropH: number;
}

/** Where a picture rendered for `layout`'s box sits inside the current box (scaled to fit, centred). */
function pictureFrame(layout: MemeTextLayout, box: MemeTextBox, cropW: number, cropH: number) {
  const pad = (layout.padRatio ?? 0) * cropW;
  const renderedW = (layout.boxW ?? box.w) * cropW;
  const renderedH = (layout.boxH ?? box.h) * cropH;
  const scale = Math.min((box.w * cropW) / Math.max(1, renderedW), (box.h * cropH) / Math.max(1, renderedH));
  const width = (renderedW + 2 * pad) * scale;
  const height = (renderedH + 2 * pad) * scale;
  return { left: (box.w * cropW - width) / 2, top: (box.h * cropH - height) / 2, width, height };
}

/**
 * The natively drawn text. A new picture is decoded invisibly and only replaces
 * the shown one once loaded, so nothing blinks while a box is resized; until
 * then the old picture is scaled into the new box.
 */
const TextPicture: React.FC<TextPictureProps> = ({ layout, box, cropW, cropH }) => {
  const [shown, setShown] = useState<MemeTextLayout | null>(null);
  const current = shown ?? layout;
  const pending = shown && shown.image !== layout.image ? layout : null;
  return (
    <>
      <Image
        pointerEvents="none"
        source={{ uri: current.image }}
        fadeDuration={0}
        onLoad={shown ? undefined : () => setShown(layout)}
        style={[styles.picture, pictureFrame(current, box, cropW, cropH)]}
      />
      {pending ? (
        <Image
          key={pending.image}
          pointerEvents="none"
          source={{ uri: pending.image }}
          fadeDuration={0}
          onLoad={() => setShown(pending)}
          style={[styles.picture, styles.hidden, pictureFrame(pending, box, cropW, cropH)]}
        />
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  layer: { position: 'absolute' },
  box: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radii.sm,
  },
  // Wider than the box so a line that measures a bit wider here is never cut off.
  lines: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '-50%',
    right: '-50%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    textAlign: 'center',
    textShadowOffset: { width: 0, height: 0 },
    textShadowColor: Colors.black,
  },
  picture: { position: 'absolute' },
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
});
