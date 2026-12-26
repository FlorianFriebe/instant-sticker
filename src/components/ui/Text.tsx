/**
 * Text and TextInput with a capped font scale: large system fonts make text bigger,
 * but never past `MAX_FONT_SCALE`, so layouts keep their shape. Use these instead of
 * the react-native ones (the linter enforces it).
 */
import React from 'react';
// eslint-disable-next-line no-restricted-imports -- the one place that wraps them
import { Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps, useWindowDimensions } from 'react-native';

import { MAX_FONT_SCALE } from '../../theme';
import { labelScale } from './narrow';

type TextRef = React.ComponentRef<typeof RNText>;
type TextInputRef = React.ComponentRef<typeof RNTextInput>;

export function Text({ maxFontSizeMultiplier = MAX_FONT_SCALE, ...rest }: TextProps & { ref?: React.Ref<TextRef> }) {
  return <RNText maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} />;
}

/**
 * Word on a button or in a row of equal parts, where there is no second line to go to: grows with
 * the system font only as far as the window has room, so no word is cut off.
 */
export function LabelText(props: TextProps & { ref?: React.Ref<TextRef> }) {
  const { width } = useWindowDimensions();
  return <Text numberOfLines={1} maxFontSizeMultiplier={labelScale(width)} {...props} />;
}

export function TextInput({
  maxFontSizeMultiplier = MAX_FONT_SCALE,
  ...rest
}: TextInputProps & { ref?: React.Ref<TextInputRef> }) {
  return <RNTextInput maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} />;
}

