import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Trash } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';

interface MultiDeleteBarProps {
  count: number;
  onDelete: () => void;
}

/** Sticky bottom bar in multi-select mode. */
export const MultiDeleteBar: React.FC<MultiDeleteBarProps> = ({
  count,
  onDelete,
}) => (
  <View style={styles.multiActionBar}>
    <Text style={styles.multiActionCount}>{count} ausgewählt</Text>
    <Pressable
      onPress={onDelete}
      disabled={count === 0}
      style={[styles.multiDeleteBtn, count === 0 && { opacity: 0.45 }]}
    >
      <Trash size={15} color={Colors.white} weight="bold" />
      <Text style={styles.multiDeleteBtnText}>
        {count > 0 ? `${count} Sticker löschen` : 'Sticker antippen'}
      </Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  multiActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  multiActionCount: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  multiDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.danger,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  multiDeleteBtnText: {
    color: Colors.white,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
});
