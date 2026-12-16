/** The one button shape of the editor tool tabs: a word, an icon or both, grey or selected (dark). */
import React from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { CaretDown } from '../../icons';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../theme';
import { useControl } from './controlSize';
import { Text } from './Text';

interface EditorButtonProps {
  label?: string;
  /** Icon before the label (or alone); gets the colour the label has. */
  icon?: (color: string) => React.ReactNode;
  /** Small square before the label, e.g. the current text colour. */
  swatch?: string;
  /** Value after the label in bold, e.g. "4 px". */
  value?: string;
  /** Selected choice, a switch that is on, or a drop button that is open. */
  selected?: boolean;
  /** Drop button: a small caret after the content; `selected` = open. */
  drop?: boolean;
  /** Icon-only button: a square of `Control.height`. */
  square?: boolean;
  /** Icon above a short label, `Control.tallHeight` high (e.g. text effects). */
  stacked?: boolean;
  /** Image above the label, for preset buttons that demonstrate their effect. */
  preview?: React.ReactNode;
  /** `true` (default) shares the row with its neighbours; `false` keeps its own width. */
  grow?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  /** For hold buttons ("Vorher halten"). */
  onPressIn?: () => void;
  onPressOut?: () => void;
  /** Overrides the label font (font choices show their own typeface). */
  labelStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  /** `switch` for on/off buttons (B, AA); default `button`. */
  role?: 'button' | 'switch';
  style?: StyleProp<ViewStyle>;
}

/**
 * Grey rounded button of `Control.height`; selected = `controlOn` (anthracite in light,
 * white in dark). Every choice in the editor tool tabs uses it, so all tabs share one finish.
 */
export function EditorButton({
  label,
  icon,
  swatch,
  value,
  selected = false,
  drop = false,
  square = false,
  stacked = false,
  preview,
  grow = true,
  disabled = false,
  onPress,
  onPressIn,
  onPressOut,
  labelStyle,
  accessibilityLabel,
  role = 'button',
  style,
}: EditorButtonProps) {
  const { colors } = useTheme();
  const c = useControl();
  const fg = selected ? colors.controlOnText : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? [label, value].filter(Boolean).join(' ')}
      accessibilityState={role === 'switch' ? { checked: selected, disabled } : { selected, disabled, expanded: drop ? selected : undefined }}
      style={[
        styles.base,
        square ? styles.square : grow ? styles.grow : styles.own,
        stacked || preview ? styles.stacked : null,
        { height: stacked ? c.tallHeight : c.height },
        square ? { width: c.height } : null,
        { backgroundColor: selected ? colors.controlOn : colors.control, opacity: disabled ? 0.4 : 1 },
        style,
      ]}
    >
      {preview}
      {icon ? icon(fg) : null}
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch, borderColor: colors.handle }]} /> : null}
      {label ? (
        <Text numberOfLines={1} style={[stacked || preview ? styles.labelSmall : styles.label, { color: fg }, labelStyle]}>
          {label}
        </Text>
      ) : null}
      {value ? (
        <Text numberOfLines={1} style={[styles.value, { color: fg }]}>
          {value}
        </Text>
      ) : null}
      {drop ? <CaretDown size={12} color={fg} weight="bold" /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    height: Control.height,
    borderRadius: Radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  grow: { flex: 1, minWidth: 0, paddingHorizontal: Space.xs },
  own: { paddingHorizontal: Space.md },
  square: { width: Control.height },
  stacked: { height: Control.tallHeight, flexDirection: 'column', gap: Space.xxs },
  swatch: { width: Space.lg, height: Space.lg, borderRadius: Radii.xs, borderWidth: StyleSheet.hairlineWidth },
  label: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  labelSmall: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  value: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
});
