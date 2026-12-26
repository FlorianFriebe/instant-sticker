/**
 * The rows of "Mein Stil" (every part with its value, switch and editor) and the draft behind
 * them; shared by the full page (phone, settings) and the panel in the tablet's settings card.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Space } from '../../theme';
import { Card, SectionLabel } from '../ui';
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
  /** False inside the tablet's own card: groups without a card of their own. */
  cards?: boolean;
}

export function MyStyleRows({ style, recentColors, onRememberColor, cards = true }: MyStyleRowsProps) {
  return (
    <>
      {STYLE_GROUPS.map((g) => {
        const rows = g.parts.map((part, i) => (
            <MyStyleRow
              key={part}
              divider={i > 0}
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
        ));
        return (
          <View key={g.title} style={styles.group}>
            <SectionLabel>{g.title}</SectionLabel>
            {cards ? <Card style={styles.card}>{rows}</Card> : <View>{rows}</View>}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: Space.xs + 2 },
  card: { paddingVertical: Space.xs },
});
