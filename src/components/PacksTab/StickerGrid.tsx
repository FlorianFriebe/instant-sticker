import React, { useRef } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../ui/Text';
import { Check, Plus } from '../../icons';
import Animated from 'react-native-reanimated';
import { PressableScale, diagonalIn, listLayout, measureRect, popIn, shrinkOut, type ViewHandle, type WindowRect, useListIntro } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { StickerTile } from '../ui';

import { PACK_COLUMNS, phoneTile } from './packGridMath';

interface StickerGridProps {
  stickers: StickerItemInfo[];
  multiSelectMode: boolean;
  selectedFileNames: string[];
  /** Short tap, with the tile's place on screen so the large view can grow out of it. */
  onPressSticker: (sticker: StickerItemInfo, origin: WindowRect | null) => void;
  onLongPressSticker: (sticker: StickerItemInfo) => void;
  /** Shows a "+ Neu" tile first that starts a new sticker for this pack. */
  onAddNew?: () => void;
  /** Tablets: columns and tile side so the whole pack fits (packGridMath.fitGrid); phones: 4 across. */
  fit?: { columns: number; tile: number } | null;
  /** Phones: stickers across, chosen by pinching (usePackPinch). */
  columns?: number;
  /** Stickers being dragged: their place stays as a faint tile while the others glide aside. */
  lifted?: string[];
}

/** Grid of the pack's stickers (4 across on phones, pinch for 3 to 6); tap opens the large view, in the action mode it selects. */
export const StickerGrid: React.FC<StickerGridProps> = ({
  stickers,
  multiSelectMode,
  selectedFileNames,
  onPressSticker,
  onLongPressSticker,
  onAddNew,
  fit = null,
  columns: phoneColumns = PACK_COLUMNS.start,
  lifted,
}) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const columns = fit?.columns ?? phoneColumns;
  // Grid sits inside the screen's horizontal padding (Space.lg on both sides).
  const tileSize = fit?.tile ?? phoneTile(width, columns, Space.lg, Space.sm);
  // C3: the grid builds up diagonally when the pack opens; later stickers pop in (C6)
  // and removed ones shrink away while the rest move up (C4).
  const intro = useListIntro(true);
  const offset = onAddNew ? 1 : 0;
  const tiles = useRef(new Map<string, ViewHandle>());
  const press = (st: StickerItemInfo) => {
    if (multiSelectMode) onPressSticker(st, null);
    else measureRect(tiles.current.get(st.fileName) ?? null, (rect) => onPressSticker(st, rect));
  };
  return (
    <View style={[styles.grid, fit && { width: columns * tileSize + (columns - 1) * Space.sm, alignSelf: 'center' }]}>
      {onAddNew && (
        <PressableScale
          onPress={onAddNew}
          pressedScale={Motion.pressScaleDeep}
          accessibilityRole="button"
          accessibilityLabel="Neuen Sticker für dieses Pack erstellen"
          style={[
            styles.tile,
            styles.addTile,
            { width: tileSize, height: tileSize },
            { borderColor: colors.accent, backgroundColor: colors.accentSurface },
          ]}
        >
          <Plus size={24} color={colors.accent} weight="bold" />
          <Text style={[styles.addLabel, { color: colors.accent }]}>Neu</Text>
        </PressableScale>
      )}
      {stickers.map((st, i) => {
        const isSel = multiSelectMode && selectedFileNames.includes(st.fileName);
        return (
          <Animated.View
            key={st.fileName}
            entering={intro ? diagonalIn(i + offset, columns) : popIn}
            exiting={shrinkOut}
            layout={listLayout}
            style={lifted?.includes(st.fileName) ? styles.lifted : undefined}
          >
            <View
              collapsable={false}
              ref={(v) => {
                if (v) tiles.current.set(st.fileName, v);
                else tiles.current.delete(st.fileName);
              }}
            >
              <StickerTile
                uri={`${st.fileUri}?v=${st.createdAt}`}
                size={tileSize}
                selected={isSel}
                onPress={() => press(st)}
                onLongPress={() => onLongPressSticker(st)}
              >
                {multiSelectMode && (
                  <View style={[styles.check, { backgroundColor: isSel ? colors.accent : colors.scrimSoft }]}>
                    {isSel && <Check size={12} color={Brand.white} weight="bold" />}
                  </View>
                )}
              </StickerTile>
            </View>
          </Animated.View>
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
  },
  lifted: { opacity: 0.3 },
  addTile: {
    borderStyle: 'dashed',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  addLabel: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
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
