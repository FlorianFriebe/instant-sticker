import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Star, Trash } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { formatKb } from './format';

interface SelectedStickerBarProps {
  sticker: StickerItemInfo;
  onSetTrayIcon: () => void;
  onDelete: () => void;
}

/** Quick actions for the single selected sticker. */
export const SelectedStickerBar: React.FC<SelectedStickerBarProps> = ({
  sticker,
  onSetTrayIcon,
  onDelete,
}) => (
  <View style={styles.selectedBar}>
    <Text style={styles.selectedBarText}>
      Sticker ausgewählt ({formatKb(sticker.sizeBytes)} KB)
    </Text>
    <View style={styles.selectedBarBtns}>
      <Pressable onPress={onSetTrayIcon} style={styles.trayIconBtn}>
        <Star size={14} color={Colors.accent} weight="fill" />
        <Text style={styles.trayIconBtnText}>Als Pack-Icon</Text>
      </Pressable>
      <Pressable onPress={onDelete} style={styles.delStickerBtn}>
        <Trash size={14} color={Colors.danger} weight="bold" />
        <Text style={styles.delStickerBtnText}>Löschen</Text>
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  selectedBar: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  selectedBarText: {
    color: Colors.textPrimary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    flex: 1,
  },
  selectedBarBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  trayIconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accentSurface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
  },
  trayIconBtnText: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  delStickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.dangerSurface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  delStickerBtnText: {
    color: Colors.danger,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
});
