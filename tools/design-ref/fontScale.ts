/** ?font=1.3: the browser has no system font size, so grow every text like Android does (up to maxFontSizeMultiplier). */
import { Dimensions, StyleSheet, Text } from 'react-native';

const SCALE = Number(new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('font') ?? 1);

if (SCALE > 1) {
  const get = Dimensions.get.bind(Dimensions);
  Dimensions.get = (dim) => ({ ...get(dim), fontScale: SCALE });

  type Render = (props: { style?: unknown; maxFontSizeMultiplier?: number }, ref: unknown) => unknown;
  const target = Text as unknown as { render: Render };
  const draw = target.render;
  target.render = (props, ref) => {
    const flat = (StyleSheet.flatten(props.style as never) ?? {}) as { fontSize?: number; lineHeight?: number };
    const by = Math.min(SCALE, props.maxFontSizeMultiplier ?? SCALE);
    const grown = {
      ...(flat.fontSize ? { fontSize: flat.fontSize * by } : null),
      ...(flat.lineHeight ? { lineHeight: flat.lineHeight * by } : null),
    };
    return draw({ ...props, style: [flat, grown] }, ref);
  };
}
