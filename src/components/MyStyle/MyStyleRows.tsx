/**
 * The rows of "Mein Stil" (every part with its value, switch and editor) and the draft behind
 * them; shared by the full page (phone, settings) and the panel in the tablet's settings card.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize } from '../../theme';
import { Text } from '../ui/Text';
import { describePart, STYLE_GROUPS, STYLE_PART_LABELS, type MyStyle, type StylePart } from '../EditorScreen/myStyle/myStyle';
import { MyStyleEditor } from './MyStyleEditor';
import { MyStyleRow } from './MyStyleRow';

/** A style being changed: the draft, the open row and how values change. */
export function useStyleDraft(initial: MyStyle) {
  const [draft, setDraft] = useState<MyStyle>(initial);
  const [open, setOpen] = useState<StylePart | null>(null);
  // Changing a value means it should be part of the style: its switch turns on.
  const turnOn = (d: MyStyle): MyStyle['parts'] => (open ? { ...d.parts, [open]: true } : d.parts);
  return {
    draft,
    setDraft,
    open,
    toggleOpen: (part: StylePart) => setOpen((cur) => (cur === part ? null : part)),
    setPart: (part: StylePart, on: boolean) => setDraft((d) => ({ ...d, parts: { ...d.parts, [part]: on } })),
    patchValue: (p: Partial<MyStyle>) => setDraft((d) => ({ ...d, ...p, parts: turnOn(d) })),
    patchText: (p: Partial<MyStyle['textStyle']>) =>
      setDraft((d) => ({ ...d, textStyle: { ...d.textStyle, ...p }, parts: turnOn(d) })),
  };
}

export type StyleDraft = ReturnType<typeof useStyleDraft>;

interface MyStyleRowsProps {
  style: StyleDraft;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

export function MyStyleRows({ style, recentColors, onRememberColor }: MyStyleRowsProps) {
  const { colors } = useTheme();
  return (
    <>
      {STYLE_GROUPS.map((g) => (
        <View key={g.title}>
          <Text style={[styles.group, { color: colors.textSecondary }]}>{g.title}</Text>
          {g.parts.map((part) => (
            <MyStyleRow
              key={part}
              label={STYLE_PART_LABELS[part]}
              value={describePart(part, style.draft)}
              on={style.draft.parts[part]}
              onToggle={(on) => style.setPart(part, on)}
              expanded={style.open === part}
              onPress={() => style.toggleOpen(part)}
            >
              <MyStyleEditor
                part={part}
                draft={style.draft}
                onPatch={style.patchValue}
                onPatchText={style.patchText}
                recentColors={recentColors}
                onRememberColor={onRememberColor}
              />
            </MyStyleRow>
          ))}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, letterSpacing: 0.5 },
});
