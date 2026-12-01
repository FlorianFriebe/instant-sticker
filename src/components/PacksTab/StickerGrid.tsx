import React from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Check } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Brand, Radii, Space } from '../../theme';
import type { StickerItemInfo } from '../../types';

const COLUMNS = 4;

interface StickerGridProps {
  stickers: StickerItemInfo[];
  multiSelectMode: boolean;
  selectedFileNames: string[];
  /** File name of the single selected sticker (single-select mode). */
  selectedFileName: string | undefined;
  onPressSticker: (sticker: StickerItemInfo, isSelected: boolean) => void;
  onLongPressSticker: (sticker: StickerItemInfo) => void;
}

/** 4-column grid of the pack's stickers with single and multi selection. */
export const StickerGrid: React.FC<StickerGridProps> = ({
  stickers,
  multiSelectMode,
  selectedFileNames,
  selectedFileName,
  onPressSticker,
  onLongPressSticker,
}) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  // Grid sits inside the screen's horizontal padding (Space.lg on both sides).
  const tileSize = Math.floor((width - Space.lg * 2 - Space.sm * (COLUMNS - 1)) / COLUMNS);
  return (
    <View style={styles.grid}>
      {stickers.map((st) => {
        const isMultiSel = selectedFileNames.includes(st.fileName);
        const isSel = multiSelectMode ? isMultiSel : selectedFileName === st.fileName;
        return (
          <Pressable
            key={st.fileName}
            onPress={() => onPressSticker(st, isSel)}
            onLongPress={() => onLongPressSticker(st)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSel }}
            accessibilityLabel="Sticker"
            style={[
              styles.tile,
              { width: tileSize, height: tileSize },
              { backgroundColor: colors.card, borderColor: isSel ? colors.accent : colors.card },
            ]}
          >
            <Image
              source={{ uri: `${st.fileUri}?v=${st.createdAt}` }}
              style={styles.img}
              resizeMode="contain"
            />
            {multiSelectMode && (
              <View
                style={[
                  styles.check,
                  { backgroundColor: isMultiSel ? colors.accent : colors.scrimSoft },
                ]}
              >
                {isMultiSel && <Check size={12} color={Brand.white} weight="bold" />}
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
  },
  tile: {
    borderRadius: Radii.lg,
    borderWidth: 3,
    padding: Space.xs,
  },
  img: {
    width: '100%',
    height: '100%',
  },
  check: {
    position: 'absolute',
    top: Space.xs,
    right: Space.xs,
    width: 24,
    height: 24,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
