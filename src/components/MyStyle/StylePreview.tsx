import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { useTheme } from '../../ThemeContext';
import { FontSize, MemeFonts, Space } from '../../theme';
import type { MyStyle } from '../EditorScreen/myStyle/myStyle';
import { LookLayer } from '../ui/LookLayer';
import { BorderPreview } from '../CropCanvas/BorderPreview';
import { resolveRadii, roundedStyle } from '../EditorScreen/crop/cornerRoundingMath';
import { previewValues } from './stylePreviewMath';

/** Largest side of the sample sticker (dp). */
const BOX = 168;
const SAMPLE_TEXT = 'Hallo';

interface StylePreviewProps {
  style: MyStyle;
}

/**
 * Sample sticker on top of "Mein Stil": format, corners, outline and text look as
 * "Anwenden" would set them, with the look as a filter. Switched-off parts stay
 * neutral, and with every text part off the sample shows no text.
 */
export const StylePreview: React.FC<StylePreviewProps> = ({ style }) => {
  const { colors } = useTheme();
  const v = previewValues(style, BOX);
  const fontSize = Math.round(Math.min(v.width, v.height) * 0.2);
  const external = v.borderKind !== 'smooth' || v.borderGap > 0;
  return (
    <View style={[styles.area, { backgroundColor: colors.segment }]}>
      <View>
      {external && <BorderPreview box={{ left: 0, top: 0, width: v.width, height: v.height }} radius={v.radius} cornerRadii={v.cornerRadii} width={v.borderWidth} gap={v.borderGap} color={v.borderColor} kind={v.borderKind} />}
      <View
        accessibilityLabel="Vorschau deines Stils"
        style={[
          styles.sticker,
          {
            width: v.width,
            height: v.height,
            ...roundedStyle(resolveRadii(v.radius, v.cornerRadii)),
            borderWidth: external ? 0 : v.borderWidth,
            borderColor: v.borderColor,
          },
        ]}
      >
        <LookLayer style={[StyleSheet.absoluteFill, styles.picture]} look={v.look} pointerEvents="none">
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.accentSurface }]} />
          <View style={[styles.head, { backgroundColor: colors.accent }]} />
          <View style={[styles.body, { backgroundColor: colors.accent }]} />
        </LookLayer>
        {v.showText ? (
        <Text
          numberOfLines={1}
          style={[
            styles.text,
            {
              fontFamily: MemeFonts[v.font],
              fontSize,
              color: v.textColor,
              textShadowColor: v.outlineWidth > 0 ? v.outlineColor : 'transparent',
              textShadowRadius: Math.max(v.outlineWidth > 0 ? 1 : 0, v.outlineWidth * 0.6),
            },
          ]}
        >
          {v.caps ? SAMPLE_TEXT.toUpperCase() : SAMPLE_TEXT}
        </Text>
        ) : null}
      </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  area: { alignItems: 'center', justifyContent: 'center', paddingVertical: Space.xl, minHeight: BOX + Space.xl * 2 },
  sticker: { overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
  picture: { alignItems: 'center' },
  head: { position: 'absolute', top: '16%', width: '36%', aspectRatio: 1, borderRadius: BOX, opacity: 0.55 },
  body: {
    position: 'absolute',
    bottom: 0,
    width: '64%',
    height: '34%',
    borderTopLeftRadius: BOX,
    borderTopRightRadius: BOX,
    opacity: 0.55,
  },
  text: {
    marginBottom: '8%',
    textAlign: 'center',
    textShadowOffset: { width: 0, height: 0 },
    lineHeight: FontSize.title * 2,
  },
});
