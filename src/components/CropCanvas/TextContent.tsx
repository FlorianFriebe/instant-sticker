import React, { useState } from 'react';
import { Image, StyleSheet, type TextStyle, View } from 'react-native';
import { Text } from '../ui/Text';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import type { LayerDraft } from './useLayerGesture';
import { Colors, MemeFonts } from '../../theme';
import type { MemeTextItem, MemeTextLayout, MemeTextStyle } from '../../types';
import { hasContent, TEXT_LINE_HEIGHT, textStretchScale } from './memeTextMath';
import { isTextAnimated } from './textAnimMath';
import { TextMotion } from './TextMotion';
import { LineDrawing } from './LineDrawing';
import { isLine } from '../EditorScreen/text/lineMath';

/** Outline thickness is given in px on a 512 px wide sticker. */
const STICKER_PX = 512;

/**
 * Fallback look until the native picture arrives (and off Android). No
 * fontWeight / fontStyle: with those React Native drops the custom font.
 */
function previewTextStyle(style: MemeTextStyle, fontSize: number, cropW: number): TextStyle {
  const outline = (style.outlinePx * cropW) / STICKER_PX;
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

interface TextContentProps {
  item: MemeTextItem;
  draft: LayerDraft;
  layout: MemeTextLayout;
  cropW: number;
  cropH: number;
  /** Loop position (0..1) for "Text → Effekt"; missing = the text stands still. */
  progress?: SharedValue<number>;
}

/** The drawn text, sticker, picture or line of one layer at its box (no touch handling). */
export const TextContent: React.FC<TextContentProps> = ({ item, draft, layout, cropW, cropH, progress }) => {
  const { box } = item;
  const shape = Boolean(item.line?.shape);
  const transform = useAnimatedStyle(() => {
    const live = draft.get();
    const b = live?.id === item.id ? live.box : box;
    if (shape) return {
      left: (b.x - b.w / 2) * cropW, top: (b.y - b.h / 2) * cropH, width: b.w * cropW, height: b.h * cropH,
      transform: [{ rotate: `${b.r ?? 0}deg` }],
    };
    return { transform: [
      { translateX: (b.x - box.x) * cropW },
      { translateY: (b.y - box.y) * cropH },
      { rotate: `${b.r ?? 0}deg` },
      { scaleX: b.w / box.w },
      { scaleY: b.h / box.h },
    ] };
  });
  if (!hasContent(item) || item.hidden) return null;
  const { sx, sy } = textStretchScale(item);
  const drawn = isLine(item) ? (
    <LineDrawing item={item} draft={draft} cropW={cropW} cropH={cropH} />
  ) : item.image ? (
    <Image source={{ uri: item.image }} fadeDuration={0} resizeMode="contain" style={StyleSheet.absoluteFill} />
  ) : layout.image ? (
    <TextPicture layout={layout} item={item} cropW={cropW} cropH={cropH} />
  ) : (
    <View style={[styles.lines, { transform: [{ scaleX: sx }, { scaleY: sy }] }]}>
      {layout.lines.map((line, i) => (
        <Text
          key={i}
          numberOfLines={1}
          style={[styles.line, previewTextStyle(item.style, layout.fontRatio * cropW, cropW)]}
        >
          {line.length > 0 ? line : ' '}
        </Text>
      ))}
    </View>
  );
  const content = item.flipX || item.flipY ? (
    <View style={[StyleSheet.absoluteFill, { transform: [{ scaleX: item.flipX ? -1 : 1 }, { scaleY: item.flipY ? -1 : 1 }] }]}>
      {drawn}
    </View>
  ) : drawn;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.box,
        {
          left: (box.x - box.w / 2) * cropW,
          top: (box.y - box.h / 2) * cropH,
          width: box.w * cropW,
          height: box.h * cropH,
          opacity: item.opacity ?? 1,
        },
        transform,
      ]}
    >
      {progress && isTextAnimated(item.style.anim) ? (
        <TextMotion anim={item.style.anim} progress={progress} width={box.w * cropW} height={box.h * cropH}>
          {content}
        </TextMotion>
      ) : (
        content
      )}
    </Animated.View>
  );
};

/**
 * Where a picture rendered for `layout`'s box sits inside the current box. The
 * text is frozen in its layout size and only stretched, so an old picture
 * stretched to the new box already looks like the new one.
 */
function pictureFrame(layout: MemeTextLayout, item: MemeTextItem, cropW: number, cropH: number) {
  const { box } = item;
  const pad = (layout.padRatio ?? 0) * cropW;
  const renderedW = Math.max(1, (layout.boxW ?? box.w) * cropW);
  const renderedH = Math.max(1, (layout.boxH ?? box.h) * cropH);
  const sx = (box.w * cropW) / renderedW;
  const sy = (box.h * cropH) / renderedH;
  const width = (renderedW + 2 * pad) * sx;
  const height = (renderedH + 2 * pad) * sy;
  return { left: (box.w * cropW - width) / 2, top: (box.h * cropH - height) / 2, width, height };
}

interface TextPictureProps {
  layout: MemeTextLayout;
  item: MemeTextItem;
  cropW: number;
  cropH: number;
}

/**
 * The natively drawn text. A new picture is decoded invisibly and only replaces
 * the shown one once loaded, so nothing blinks while a box is resized.
 */
const TextPicture: React.FC<TextPictureProps> = ({ layout, item, cropW, cropH }) => {
  const [shown, setShown] = useState<MemeTextLayout | null>(null);
  const current = shown ?? layout;
  const pending = shown && shown.image !== layout.image ? layout : null;
  return (
    <>
      <Image
        source={{ uri: current.image }}
        fadeDuration={0}
        resizeMode="stretch"
        onLoad={shown ? undefined : () => setShown(layout)}
        style={[styles.picture, pictureFrame(current, item, cropW, cropH)]}
      />
      {pending ? (
        <Image
          key={pending.image}
          source={{ uri: pending.image }}
          fadeDuration={0}
          resizeMode="stretch"
          onLoad={() => setShown(pending)}
          style={[styles.picture, styles.hidden, pictureFrame(pending, item, cropW, cropH)]}
        />
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  box: { position: 'absolute' },
  hidden: { opacity: 0 },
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
});
