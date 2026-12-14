/**
 * Strip of everything on the sticker (texts, emoji stickers, every pen line), shown in
 * Text, Stift and Sticker. Tap selects (and switches to the element's sub-tab), × deletes;
 * next to a selected text or sticker sit the chain, the scissor (cut at the picture's edge) and
 * ⋯ for the element menu.
 */
import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { DotsThree, LinkSimple, LinkSimpleBreak, Plus, Scribble, X } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, MemeFonts, Radii, Space } from '../../../theme';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { ScissorIcon } from '../ToolIcons';
import type { CanvasElement } from './elementList';

interface ElementStripProps {
  elements: CanvasElement[];
  /** Selected text or emoji layer. */
  selectedId: string | null;
  /** Selected pen line. */
  selectedLine: number | null;
  onSelect: (el: CanvasElement) => void;
  onRemove: (el: CanvasElement) => void;
  /** Chain of the selected text or emoji: closed = it only grows evenly. */
  locked: boolean;
  onToggleLock: () => void;
  /** Scissor of the selected text or emoji: on = cut off at the picture's edge. */
  clipped: boolean;
  onToggleClip: () => void;
  /** ⋯ of the selected text or sticker: the element menu (front/back, copy, hide, lock, opacity). */
  onMenu?: () => void;
  /** "+" at the end (Text: a new text); none = no button. */
  onAdd?: () => void;
  addLabel?: string;
}

const LABEL_MAX = 92;
const LINE_ICON = 18;
const X_SIZE = 20;

/** Chips of `Control.chipHeight`; the selected one has an orange ring and a dark ×. */
export function ElementStrip({
  elements,
  selectedId,
  selectedLine,
  onSelect,
  onRemove,
  locked,
  onToggleLock,
  clipped,
  onToggleClip,
  onMenu,
  addLabel,
  onAdd,
}: ElementStripProps) {
  const { colors } = useTheme();
  const isSel = (el: CanvasElement) => (el.kind === 'line' ? el.index === selectedLine : el.id === selectedId);
  const empty = elements.length === 0;

  return (
    <ScrollView
      horizontal
      // Only as tall as its chips: a ScrollView grows by default and took half the tab.
      style={styles.strip}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {elements.map((el) => {
        const on = isSel(el);
        const key = el.kind === 'line' ? `line-${el.index}` : el.id;
        const name =
          el.kind === 'text'
            ? `Text ${el.num}: ${el.label}`
            : el.kind === 'emoji'
              ? `Sticker ${el.label}`
              : el.kind === 'image'
                ? 'Bild-Sticker'
                : `Linie ${el.index + 1}`;
        return (
          <React.Fragment key={key}>
            <PressableScale
              onPress={() => onSelect(el)}
              accessibilityRole="button"
              accessibilityLabel={name}
              accessibilityState={{ selected: on }}
              style={[
                styles.chip,
                on ? styles.chipOn : null,
                { backgroundColor: on ? colors.sheet : colors.control, borderColor: on ? colors.selection : 'transparent' },
              ]}
            >
              {el.kind === 'text' ? (
                <>
                  <Text style={[styles.num, { color: on ? colors.selection : colors.textSecondary }]}>{el.num}</Text>
                  <Text numberOfLines={1} style={[styles.label, { color: colors.textPrimary }]}>
                    {el.label}
                  </Text>
                </>
              ) : el.kind === 'emoji' ? (
                <Text style={styles.emoji}>{el.label}</Text>
              ) : el.kind === 'image' ? (
                <Image source={{ uri: el.uri }} style={styles.picture} resizeMode="contain" />
              ) : (
                <Scribble size={LINE_ICON} color={el.color} weight="bold" />
              )}
              {on ? (
                <PressableScale
                  onPress={() => onRemove(el)}
                  hitSlop={Space.sm}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} löschen`}
                  style={[styles.x, { backgroundColor: colors.controlOn }]}
                >
                  <X size={11} color={colors.controlOnText} weight="bold" />
                </PressableScale>
              ) : null}
            </PressableScale>
            {on && el.kind !== 'line' ? (
              <EditorButton
                square
                selected={locked}
                role="switch"
                accessibilityLabel="Seitenverhältnis halten"
                icon={(c) => (locked ? <LinkSimple size={16} color={c} weight="bold" /> : <LinkSimpleBreak size={16} color={c} weight="bold" />)}
                onPress={onToggleLock}
              />
            ) : null}
            {on && el.kind !== 'line' ? (
              <EditorButton
                square
                selected={clipped}
                role="switch"
                accessibilityLabel={clipped ? 'Am Bildrand abgeschnitten' : 'Ganz zeigen, auch über den Bildrand'}
                icon={(c) => <ScissorIcon size={16} color={c} crossed={!clipped} />}
                onPress={onToggleClip}
              />
            ) : null}
            {on && el.kind !== 'line' && onMenu ? (
              <EditorButton
                square
                accessibilityLabel="Mehr zu diesem Element"
                icon={(c) => <DotsThree size={18} color={c} weight="bold" />}
                onPress={onMenu}
              />
            ) : null}
          </React.Fragment>
        );
      })}
      {onAdd ? (
        <PressableScale
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={addLabel ?? 'Hinzufügen'}
          style={[styles.chip, styles.add, empty ? styles.addWide : null, { borderColor: colors.handle }]}
        >
          <Plus size={16} color={colors.accent} weight="bold" />
          {empty && addLabel ? <Text style={[styles.addLabel, { color: colors.textPrimary }]}>{addLabel}</Text> : null}
        </PressableScale>
      ) : null}
      {empty && !onAdd ? <View style={styles.spacer} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 0, flexShrink: 0 },
  row: { gap: Control.gap, alignItems: 'center' },
  chip: {
    height: Control.chipHeight,
    minWidth: Control.chipHeight,
    borderRadius: Radii.control,
    borderWidth: 2,
    paddingHorizontal: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  chipOn: { paddingRight: Space.xs },
  num: { fontFamily: Fonts.bold, fontSize: FontSize.xs },
  label: { maxWidth: LABEL_MAX, fontFamily: MemeFonts.meme, fontSize: FontSize.md },
  emoji: { fontSize: FontSize.xl },
  picture: { width: Control.chipHeight - Space.sm, height: Control.chipHeight - Space.sm },
  x: { width: X_SIZE, height: X_SIZE, borderRadius: Radii.xs, alignItems: 'center', justifyContent: 'center' },
  add: { borderStyle: 'dashed', borderWidth: 1.5, paddingHorizontal: 0 },
  addWide: { paddingHorizontal: Space.md },
  addLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  spacer: { height: Control.chipHeight },
});
