import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PencilSimple, Trash } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, MemeFonts, Radii, Space } from '../../theme';
import type { MemeTextItem } from '../../types';

interface MemeTextRowProps {
  item: MemeTextItem;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onRemove: () => void;
}

const BADGE = 22;
const ACTION = 36;
const ROW_HEIGHT = 48;

/** One text in the Text tab's list: number, preview in its font, edit and delete. */
export function MemeTextRow({ item, index, selected, onSelect, onEdit, onRemove }: MemeTextRowProps) {
  const { colors } = useTheme();
  const shown = item.text.trim().replace(/\s*\n\s*/g, ' · ');
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`Text ${index + 1} auswählen`}
      style={[
        styles.row,
        {
          backgroundColor: selected ? colors.sheet : colors.segment,
          borderColor: selected ? colors.accent : 'transparent',
        },
      ]}
    >
      <View style={[styles.badge, { backgroundColor: selected ? colors.accent : colors.line }]}>
        <Text style={[styles.badgeText, { color: selected ? colors.accentOn : colors.textPrimary }]}>
          {index + 1}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        style={[
          styles.preview,
          { color: shown ? colors.textPrimary : colors.textSecondary },
          shown
            ? {
                fontFamily: MemeFonts[item.style.font],
                fontStyle: item.style.italic ? 'italic' : 'normal',
              }
            : null,
        ]}
      >
        {shown ? (item.style.caps ? shown.toUpperCase() : shown) : 'Leerer Text'}
      </Text>
      {selected ? (
        <Pressable
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel="Text bearbeiten"
          style={[styles.action, { backgroundColor: colors.segment }]}
        >
          <PencilSimple size={18} color={colors.textPrimary} />
        </Pressable>
      ) : null}
      <Pressable
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel="Text löschen"
        style={[styles.action, { backgroundColor: selected ? colors.segment : 'transparent' }]}
      >
        <Trash size={18} color={selected ? colors.textPrimary : colors.textSecondary} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    height: ROW_HEIGHT,
    borderRadius: Radii.lg,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingLeft: Space.md,
    paddingRight: Space.xs,
  },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: Fonts.bold, fontSize: FontSize.xs },
  preview: { flex: 1, fontSize: FontSize.lg },
  action: {
    width: ACTION,
    height: ACTION,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
