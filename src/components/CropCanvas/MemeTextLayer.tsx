import React, { useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, Text, type TextStyle, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Colors, MemeFonts, Radii, Space } from '../../theme';
import type { MemeTextBox, MemeTextStyle, OutlineWidth } from '../../types';
import type { Box } from './cropMath';
import { moveTextBox, previewFontSize, scaleTextBox } from './memeTextMath';

export type MemeTextField = 'top' | 'bottom';

interface MemeTextLayerProps {
  cropPx: Box;
  topText: string;
  bottomText: string;
  topBox: MemeTextBox;
  bottomBox: MemeTextBox;
  textStyle: MemeTextStyle;
  /** Shows frames and handles and makes the texts draggable. */
  editing: boolean;
  onChangeBox: (field: MemeTextField, box: MemeTextBox) => void;
}

/** Text-shadow radius approximating the native outline width (preview only). */
const OUTLINE_SHADOW: Record<OutlineWidth, number> = { none: 0, thin: 2, medium: 3.5, thick: 5 };
/** Same wrap width as the native renderer (90 % of the sticker). */
const WRAP_RATIO = 0.9;
const HANDLE = 22;

function previewTextStyle(style: MemeTextStyle, fontSize: number): TextStyle {
  const shadow = OUTLINE_SHADOW[style.outlineWidth];
  return {
    fontSize,
    lineHeight: fontSize * 1.12,
    fontFamily: MemeFonts[style.font],
    color: style.color,
    fontWeight: style.bold ? '700' : '400',
    fontStyle: style.italic ? 'italic' : 'normal',
    textDecorationLine:
      style.underline && style.strike
        ? 'underline line-through'
        : style.underline
        ? 'underline'
        : style.strike
        ? 'line-through'
        : 'none',
    textShadowColor: shadow > 0 ? style.outlineColor : 'transparent',
    textShadowRadius: shadow,
  };
}

/** Both meme texts over the crop; in text mode each can be moved and resized. */
export const MemeTextLayer: React.FC<MemeTextLayerProps> = ({
  cropPx,
  topText,
  bottomText,
  topBox,
  bottomBox,
  textStyle,
  editing,
  onChangeBox,
}) => {
  const item = (field: MemeTextField, text: string, box: MemeTextBox) =>
    text.trim().length > 0 ? (
      <DraggableText
        key={field}
        text={textStyle.caps ? text.trim().toUpperCase() : text.trim()}
        box={box}
        cropW={cropPx.width}
        cropH={cropPx.height}
        textStyle={textStyle}
        editing={editing}
        onChange={(next) => onChangeBox(field, next)}
      />
    ) : null;

  return (
    <View
      pointerEvents={editing ? 'box-none' : 'none'}
      style={[
        styles.layer,
        { left: cropPx.left, top: cropPx.top, width: cropPx.width, height: cropPx.height },
      ]}
    >
      {item('top', topText, topBox)}
      {item('bottom', bottomText, bottomBox)}
    </View>
  );
};

interface DraggableTextProps {
  text: string;
  box: MemeTextBox;
  cropW: number;
  cropH: number;
  textStyle: MemeTextStyle;
  editing: boolean;
  onChange: (box: MemeTextBox) => void;
}

interface DragStart {
  box: MemeTextBox;
  pageX: number;
  pageY: number;
  width: number;
}

const DraggableText: React.FC<DraggableTextProps> = ({
  text,
  box,
  cropW,
  cropH,
  textStyle,
  editing,
  onChange,
}) => {
  const { colors } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const drag = useRef<DragStart | null>(null);

  const begin = (e: GestureResponderEvent) => {
    drag.current = {
      box,
      pageX: e.nativeEvent.pageX,
      pageY: e.nativeEvent.pageY,
      width: size.width,
    };
  };
  const delta = (e: GestureResponderEvent) => {
    const s = drag.current;
    return s ? { s, dx: e.nativeEvent.pageX - s.pageX, dy: e.nativeEvent.pageY - s.pageY } : null;
  };
  const end = () => {
    drag.current = null;
  };

  const wrapW = cropW * WRAP_RATIO;
  const fontSize = previewFontSize(cropW, cropH, box.scale);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.anchor,
        { left: box.x * cropW - wrapW / 2, top: box.y * cropH - size.height / 2, width: wrapW },
      ]}
    >
      <View
        onLayout={(e) => setSize(e.nativeEvent.layout)}
        onStartShouldSetResponder={() => editing}
        onResponderTerminationRequest={() => false}
        onResponderGrant={begin}
        onResponderMove={(e) => {
          const d = delta(e);
          if (d) onChange(moveTextBox(d.s.box, d.dx, d.dy, cropW, cropH));
        }}
        onResponderRelease={end}
        onResponderTerminate={end}
        style={[styles.frame, { borderColor: editing ? colors.accent : 'transparent' }]}
      >
        <Text numberOfLines={2} style={[styles.text, previewTextStyle(textStyle, fontSize)]}>
          {text}
        </Text>
        {editing ? (
          <View
            accessibilityLabel="Textgröße ändern"
            hitSlop={Space.md}
            onStartShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={begin}
            onResponderMove={(e) => {
              const d = delta(e);
              if (d) onChange(scaleTextBox(d.s.box, d.dx, d.dy, d.s.width));
            }}
            onResponderRelease={end}
            onResponderTerminate={end}
            style={[styles.handle, { backgroundColor: colors.accent, borderColor: colors.accentOn }]}
          />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  anchor: { position: 'absolute', alignItems: 'center' },
  frame: {
    paddingHorizontal: Space.xs,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: Radii.sm,
  },
  text: {
    textAlign: 'center',
    textShadowOffset: { width: 0, height: 0 },
    textShadowColor: Colors.black,
  },
  handle: {
    position: 'absolute',
    right: -HANDLE / 2,
    bottom: -HANDLE / 2,
    width: HANDLE,
    height: HANDLE,
    borderRadius: HANDLE / 2,
    borderWidth: 2,
  },
});
