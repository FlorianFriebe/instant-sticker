import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus, Trash } from 'phosphor-react-native';
import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, MemeFonts, Radii, Space } from '../../theme';
import type { MemeTextItem } from '../../types';

interface TextChipsProps {
  texts: MemeTextItem[];
  selectedId: string | null;
  canAdd: boolean;
  onAdd: () => void;
  onSelect: (id: string) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
}

const CHIP = 40;
const BADGE = 22;
const CHIP_MAX_WIDTH = 116;

/**
 * The sticker's texts as numbered chips. Tap selects a text, tapping the
 * selected one opens the keyboard; "+" adds a text, the bin deletes the selected one.
 */
export function TextChips({ texts, selectedId, canAdd, onAdd, onSelect, onEdit, onRemove }: TextChipsProps) {
  const { colors } = useTheme();
  const empty = texts.length === 0;
  return (
    <View style={styles.row}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.scroll}>
        {texts.map((t, i) => {
          const on = t.id === selectedId;
          return (
            <PressableScale
              key={t.id}
              onPress={() => {
                if (on) onEdit(t.id);
                else {
                  haptic('select');
                  onSelect(t.id);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={`Text ${i + 1}: ${t.text || 'leer'}`}
              accessibilityHint={on ? 'Tippen zum Schreiben' : undefined}
              accessibilityState={{ selected: on }}
              style={[
                styles.chip,
                {
                  backgroundColor: on ? colors.sheet : colors.segment,
                  borderColor: on ? colors.accent : 'transparent',
                },
              ]}
            >
              <View style={[styles.badge, { backgroundColor: on ? colors.accent : colors.handle }]}>
                <Text style={[styles.badgeText, { color: on ? colors.accentOn : colors.textPrimary }]}>{i + 1}</Text>
              </View>
              <Text numberOfLines={1} style={[styles.chipText, { color: colors.textPrimary }]}>
                {(t.style.caps ? t.text.toUpperCase() : t.text).replace(/\n/g, ' ') || '…'}
              </Text>
            </PressableScale>
          );
        })}
        {canAdd ? (
          <PressableScale
            onPress={onAdd}
            hapticOnPress="select"
            accessibilityRole="button"
            accessibilityLabel="Text hinzufügen"
            style={[styles.add, empty ? styles.addWide : null, { borderColor: colors.handle }]}
          >
            <Plus size={18} color={colors.accent} weight="bold" />
            {empty ? <Text style={[styles.addLabel, { color: colors.textPrimary }]}>Text hinzufügen</Text> : null}
          </PressableScale>
        ) : null}
      </ScrollView>
      {!empty ? (
        <PressableScale
          onPress={() => {
            if (!selectedId) return;
            haptic('select');
            onRemove(selectedId);
          }}
          disabled={!selectedId}
          accessibilityRole="button"
          accessibilityLabel="Text löschen"
          accessibilityState={{ disabled: !selectedId }}
          style={[styles.trash, { backgroundColor: colors.segment, opacity: selectedId ? 1 : 0.4 }]}
        >
          <Trash size={18} color={colors.textPrimary} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  scroll: { flex: 1 },
  chips: { gap: Space.sm, alignItems: 'center' },
  chip: {
    height: CHIP,
    maxWidth: CHIP_MAX_WIDTH,
    borderRadius: Radii.pill,
    borderWidth: 2,
    paddingLeft: Space.xs,
    paddingRight: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  badge: { width: BADGE, height: BADGE, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: Fonts.bold, fontSize: FontSize.xs },
  chipText: { flexShrink: 1, fontFamily: MemeFonts.meme, fontSize: FontSize.md },
  add: {
    height: CHIP,
    minWidth: CHIP,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  addWide: { paddingHorizontal: Space.lg },
  addLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  trash: { width: CHIP, height: CHIP, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
});
