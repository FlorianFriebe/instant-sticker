/**
 * Text and TextInput with a capped font scale: large system fonts make text bigger,
 * but never past `MAX_FONT_SCALE`, so layouts keep their shape. Use these instead of
 * the react-native ones (the linter enforces it).
 */
import React from 'react';
// eslint-disable-next-line no-restricted-imports -- the one place that wraps them
import { Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps } from 'react-native';

import { MAX_FONT_SCALE } from '../../theme';

type TextRef = React.ComponentRef<typeof RNText>;
type TextInputRef = React.ComponentRef<typeof RNTextInput>;

export function Text({ maxFontSizeMultiplier = MAX_FONT_SCALE, ...rest }: TextProps & { ref?: React.Ref<TextRef> }) {
  return <RNText maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} />;
}

export function TextInput({
  maxFontSizeMultiplier = MAX_FONT_SCALE,
  ...rest
}: TextInputProps & { ref?: React.Ref<TextInputRef> }) {
  return <RNTextInput maxFontSizeMultiplier={maxFontSizeMultiplier} {...rest} />;
}

