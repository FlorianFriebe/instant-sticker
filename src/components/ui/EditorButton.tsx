/** The one button shape of the editor tool tabs: a word, an icon or both, grey or selected (dark). */
import React from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { CaretDown } from '../../icons';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Control, Fonts, FontSize, LayerLayout, Radii, Space } from '../../theme';
import { useControl } from './controlSize';
import { useLabelSize, useNarrow } from './narrow';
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
  /** The one main action of a tab ("Motiv ausschneiden"): orange. */
  accent?: boolean;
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
  /** Long press (e.g. an own value for a ratio button); the caller gives the haptic. */
  onLongPress?: () => void;
  /** Small orange dot at the top right: the button holds a changed value. */
  marked?: boolean;
  /** Toggle with several states: small dots under the content, the current one orange. */
  states?: { count: number; index: number };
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
  accent = false,
  drop = false,
  square = false,
  stacked = false,
  preview,
  grow = true,
  disabled = false,
  onPress,
  onPressIn,
  onPressOut,
  onLongPress,
  marked = false,
  states,
  labelStyle,
  accessibilityLabel,
  role = 'button',
  style,
}: EditorButtonProps) {
  const { colors } = useTheme();
  const c = useControl();
  const fit = useLabelSize();
  const narrow = useNarrow();
  const fg = accent ? colors.accentOn : selected ? colors.controlOnText : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      onLongPress={onLongPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? [label, value].filter(Boolean).join(' ')}
      accessibilityState={role === 'switch' ? { checked: selected, disabled } : { selected, disabled, expanded: drop ? selected : undefined }}
      hitSlop={{ top: c.rowGap / 2, bottom: c.rowGap / 2, left: c.gap / 2, right: c.gap / 2 }}
      style={[
        styles.base,
        square ? styles.square : grow ? styles.grow : styles.own,
        stacked || preview ? styles.stacked : null,
        { height: stacked ? c.tallHeight : c.height },
        square ? { width: c.height } : grow && narrow ? styles.tight : null,
        { backgroundColor: accent ? colors.accent : selected ? colors.controlOn : colors.control, opacity: disabled ? 0.4 : 1 },
        style,
      ]}
    >
      {preview}
      {icon && !(narrow && label && !stacked) ? icon(fg) : null}
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch, borderColor: colors.handle }]} /> : null}
      {label ? (
        <Text numberOfLines={1} style={[stacked || preview ? styles.labelSmall : styles.label, { color: fg, fontSize: fit(stacked || preview ? FontSize.xs : FontSize.sm) }, labelStyle]}>
          {label}
        </Text>
      ) : null}
      {value ? (
        <Text numberOfLines={1} style={[styles.value, { color: fg }]}>
          {value}
        </Text>
      ) : null}
      {drop ? <CaretDown size={12} color={fg} weight="bold" /> : null}
      {marked ? <View style={[styles.mark, { backgroundColor: colors.accent }]} /> : null}
      {states ? (
        <View style={styles.states} pointerEvents="none">
          {Array.from({ length: states.count }, (_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i === states.index ? colors.accent : colors.handle }]} />
          ))}
        </View>
      ) : null}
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
  tight: { paddingHorizontal: Space.xxs },
  own: { paddingHorizontal: Space.md },
  square: { width: Control.height },
  stacked: { height: Control.tallHeight, flexDirection: 'column', gap: Space.xxs },
  swatch: { width: Space.lg, height: Space.lg, borderRadius: Radii.xs, borderWidth: StyleSheet.hairlineWidth },
  label: { flexShrink: 1, fontFamily: Fonts.semibold },
  labelSmall: { flexShrink: 1, fontFamily: Fonts.semibold },
  value: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  mark: {
    position: 'absolute',
    top: Space.xs,
    right: Space.xs,
    width: LayerLayout.dot,
    height: LayerLayout.dot,
    borderRadius: LayerLayout.dot / 2,
  },
  states: { position: 'absolute', bottom: Space.xxs, flexDirection: 'row', gap: LayerLayout.dotGap },
  dot: { width: LayerLayout.dot, height: LayerLayout.dot, borderRadius: LayerLayout.dot / 2 },
});
