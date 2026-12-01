import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { formatKb } from './format';

interface StickerGridProps {
  stickers: StickerItemInfo[];
  multiSelectMode: boolean;
  selectedFileNames: string[];
  /** File name of the single selected sticker (single-select mode). */
  selectedFileName: string | undefined;
  onPressSticker: (sticker: StickerItemInfo, isSelected: boolean) => void;
  onLongPressSticker: (sticker: StickerItemInfo) => void;
}

/** 3-column grid of the pack's stickers with single and multi selection. */
export const StickerGrid: React.FC<StickerGridProps> = ({
  stickers,
  multiSelectMode,
  selectedFileNames,
  selectedFileName,
  onPressSticker,
  onLongPressSticker,
}) => (
  <View style={styles.stickerGrid}>
    {stickers.map((st) => {
      const isMultiSel = selectedFileNames.includes(st.fileName);
      const isSel = multiSelectMode
        ? isMultiSel
        : selectedFileName === st.fileName;
      return (
        <Pressable
          key={st.fileName}
          onPress={() => onPressSticker(st, isSel)}
          onLongPress={() => onLongPressSticker(st)}
          style={[styles.stickerTile, isSel && styles.stickerTileSelected]}
        >
          <Image
            source={{ uri: `${st.fileUri}?v=${st.createdAt}` }}
            style={styles.stickerImg}
            resizeMode="contain"
          />
          {multiSelectMode && (
            <View style={styles.multiCheckBadge}>
              {isMultiSel ? (
                <CheckCircle size={18} color={Colors.accent} weight="fill" />
              ) : (
                <View style={styles.multiUncheckedCircle} />
              )}
            </View>
          )}
          <Text style={styles.stickerMeta}>{formatKb(st.sizeBytes)} KB</Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  stickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
  },
  stickerTile: {
    width: '31.4%',
    aspectRatio: 0.9,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: Space.sm,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stickerTileSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.elevated,
  },
  stickerImg: {
    width: '100%',
    flex: 1,
  },
  stickerMeta: {
    color: Colors.textMuted,
    fontSize: FontSize.tiny,
    marginTop: Space.xs,
  },
  multiCheckBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  multiUncheckedCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
    backgroundColor: Colors.overlaySoft,
  },
});
