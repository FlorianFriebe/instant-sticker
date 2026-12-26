import React, { useRef } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../ui/Text';
import { Check, Plus } from '../../icons';
import Animated from 'react-native-reanimated';
import { PressableScale, listLayout, measureRect, type ViewHandle, type WindowRect } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, GridLayout, gridTileRadius, Motion, Radii, Space } from '../../theme';
import type { ArrivingSticker } from '../../app/usePackArrival';
import type { StickerItemInfo } from '../../types';
import { moveOfAction, stickerMoveActions, stickerSpokenName } from './stickerSpoken';
import { StickerTile } from '../ui';

import { PACK_COLUMNS, phoneTile } from './packGridMath';
import { stickerDisplayUri } from './stickerUri';
import { StickerDragGap } from './StickerDragGap';
import { useStickerDragOut } from './useStickerDragOut';

interface StickerGridProps {
  /** Enables native drag on hold while the app shares the screen. */
  dragPackId?: string;
  stickers: StickerItemInfo[];
  multiSelectMode: boolean;
  selectedFileNames: string[];
  /** Short tap, with the tile's place on screen so the large view can grow out of it. */
  onPressSticker: (sticker: StickerItemInfo, origin: WindowRect | null) => void;
  onLongPressSticker: (sticker: StickerItemInfo) => void;
  /** TalkBack "Nach vorne" / "Nach hinten", the way to the pack's order without dragging. */
  onMoveSticker?: (fileName: string, by: -1 | 1) => void;
  /** Shows a "+ Neu" tile first that starts a new sticker for this pack. */
  onAddNew?: () => void;
  /** Tablets: columns and tile side so the whole pack fits (packGridMath.fitGrid); phones: 4 across. */
  fit?: { columns: number; tile: number } | null;
  /** Phones: stickers across, chosen by pinching (usePackPinch). */
  columns?: number;
  /** Stickers being dragged: their place becomes an empty gap while the others glide aside. */
  lifted?: string[];
  /** The new sticker that flies in from the save flow: its tile stays empty and is measured from outside. */
  arriving?: ArrivingSticker;
  /** True while reordering in-pack so neighbours glide smoothly without colliding with mount/rotation layout. */
  animateLayout?: boolean;
  /** True to animate GIF stickers; false shows their cached static first frame. */
  playAnimated?: boolean;
}

/** Grid of the pack's stickers (4 across on phones, pinch for 3 to 6); tap opens the large view, in the action mode it selects. */
export const StickerGrid: React.FC<StickerGridProps> = ({
  dragPackId,
  stickers,
  multiSelectMode,
  selectedFileNames,
  onPressSticker,
  onLongPressSticker,
  onMoveSticker,
  onAddNew,
  fit = null,
  columns: phoneColumns = PACK_COLUMNS.start,
  lifted,
  arriving,
  animateLayout = false,
  playAnimated = true,
}) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const columns = fit?.columns ?? phoneColumns;
  // Grid sits inside the screen's horizontal padding (GridLayout.edgeInset on both sides).
  const tileSize = fit?.tile ?? phoneTile(width, columns, GridLayout.edgeInset, GridLayout.gap);
  const tileRadius = gridTileRadius(columns);
  const tiles = useRef(new Map<string, ViewHandle>());
  const external = useStickerDragOut(dragPackId);
  const press = (st: StickerItemInfo) => {
    if (multiSelectMode) onPressSticker(st, null);
    else measureRect(tiles.current.get(st.fileName) ?? null, (rect) => onPressSticker(st, rect));
  };
  return (
    <View style={[styles.grid, fit && { width: columns * tileSize + (columns - 1) * GridLayout.gap, alignSelf: 'center' }]}>
      {onAddNew && (
        <PressableScale
          onPress={onAddNew}
          pressedScale={Motion.pressScaleDeep}
          accessibilityRole="button"
          accessibilityLabel="Neuen Sticker für dieses Pack erstellen"
          style={[
            styles.addTile,
            { width: tileSize, height: tileSize, borderRadius: tileRadius },
            { borderColor: colors.accent, backgroundColor: colors.accentSurface },
          ]}
        >
          <Plus size={24} color={colors.accent} weight="bold" />
          <Text style={[styles.addLabel, { color: colors.accentText }]}>Neu</Text>
        </PressableScale>
      )}
      {stickers.map((st, index) => {
        const isSel = multiSelectMode && selectedFileNames.includes(st.fileName);
        const arrives = arriving?.fileName === st.fileName;
        const isLifted = arrives || (lifted?.includes(st.fileName) ?? false);
        // No Reanimated entering/exiting here: on Android Fabric, entering starts every tile at
        // opacity 0 (cloneViewWithoutOpacity) and collides with tablet fitGrid/rotation layout
        // updates, leaving tiles permanently invisible. GrowFromCard handles the pack open motion.
        return (
          <Animated.View
            key={st.fileName}
            layout={animateLayout ? listLayout : undefined}
            style={isLifted ? styles.lifted : styles.shown}
          >
            <View
              collapsable={false}
              ref={(v) => {
                if (v) tiles.current.set(st.fileName, v);
                else tiles.current.delete(st.fileName);
                if (arrives) arriving.tile.current = v;
              }}
            >
              <StickerTile
                uri={stickerDisplayUri(st, playAnimated)}
                hasSound={st.hasSound}
                accessibilityLabel={stickerSpokenName(st, index, stickers.length)}
                accessibilityActions={onMoveSticker ? stickerMoveActions(index, stickers.length) : undefined}
                onAccessibilityAction={(e) => {
                  const by = moveOfAction(e.nativeEvent.actionName);
                  if (by !== null) onMoveSticker?.(st.fileName, by);
                }}
                size={tileSize}
                radius={tileRadius}
                selected={isSel}
                onPress={() => press(st)}
                onLongPress={() => {
                  if (dragPackId) void external.start(st.fileName, tiles.current.get(st.fileName) ?? null, true);
                  else onLongPressSticker(st);
                }}
              >
                {multiSelectMode && (
                  <View style={[styles.check, { backgroundColor: isSel ? colors.accent : colors.scrimSoft }]}>
                    {isSel && <Check size={12} color={colors.accentOn} weight="bold" />}
                  </View>
                )}
              </StickerTile>
              {dragPackId ? <StickerDragGap visible={external.dragging === st.fileName} /> : null}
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
    gap: GridLayout.gap,
  },
  shown: { opacity: 1 },
  lifted: { opacity: 0 },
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
