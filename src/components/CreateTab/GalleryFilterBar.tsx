import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ScrollView } from 'react-native-gesture-handler';
import { ArrowDown, SlidersHorizontal } from '../../icons';
import { glide, usePagerGesture } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { FilterControl, Space } from '../../theme';
import type { GalleryFilter } from '../../types';
import { Chip } from '../ui';
import { FILTERS } from './galleryLayout';

const BUTTON_WIDTH = FilterControl.touchSize + Space.xs;
/** Width of the soft fade the chips run into before the filter button. */
const FADE = Space.xl + Space.sm;

interface GalleryFilterBarProps {
  filter: GalleryFilter;
  onSelectFilter: (filter: GalleryFilter) => void;
  sortAsc: boolean;
  onToggleSort: () => void;
  /** Filter button at the end of the row (time range, sort); without it the sort shows as a chip. */
  onOpenFilters?: () => void;
  /** A time range or the oldest-first order is set: the button shows a dot. */
  filtersActive?: boolean;
}

/**
 * One row like a phone gallery: the kind of media as chips that scroll sideways, and
 * (on the main page) a fixed filter button on the right for the time range and order.
 */
export const GalleryFilterBar: React.FC<GalleryFilterBarProps> = ({
  filter,
  onSelectFilter,
  sortAsc,
  onToggleSort,
  onOpenFilters,
  filtersActive = false,
}) => {
  const { colors } = useTheme();
  // U3: the sort arrow turns round instead of being swapped.
  const turn = useSharedValue(sortAsc ? 180 : 0);
  useEffect(() => {
    turn.set(glide(sortAsc ? 180 : 0));
  }, [sortAsc, turn]);
  const arrowStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  // Swiping on the chips scrolls them instead of switching the main tab.
  const pagerGesture = usePagerGesture();
  return (
    <View style={styles.bar}>
      <ScrollView
        horizontal
        block={pagerGesture}
        showsHorizontalScrollIndicator={false}
        style={styles.chips}
        contentContainerStyle={[styles.row, onOpenFilters ? styles.rowBeforeButton : null]}
      >
        {FILTERS.map((f) => (
          <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => onSelectFilter(f.id)} />
        ))}
        {onOpenFilters ? null : (
          <Chip
            label={sortAsc ? 'Älteste' : 'Neueste'}
            onPress={onToggleSort}
            icon={(foreground) => (
              <Animated.View style={arrowStyle}>
                <ArrowDown size={FilterControl.iconSize} color={foreground} weight="regular" />
              </Animated.View>
            )}
          />
        )}
      </ScrollView>
      {onOpenFilters ? (
        // The chips slide under the button and fade out before it, instead of a hard cut.
        <View style={styles.end} pointerEvents="box-none">
          <Svg pointerEvents="none" width={FADE} height={FilterControl.touchSize}>
            <Defs>
              <LinearGradient id="filter-fade" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={colors.bg} stopOpacity={0} />
                <Stop offset="1" stopColor={colors.bg} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={FADE} height={FilterControl.touchSize} fill="url(#filter-fade)" />
          </Svg>
          <View style={[styles.buttonBack, { backgroundColor: colors.bg }]}>
            <Chip
              label={filtersActive ? 'Filter (aktiv)' : 'Filter'}
              onPress={onOpenFilters}
              iconOnly
              selected={filtersActive}
              marked={filtersActive}
              icon={(foreground) => <SlidersHorizontal size={FilterControl.iconSize} color={foreground} weight="regular" />}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  chips: { flex: 1 },
  row: { minHeight: FilterControl.touchSize, alignItems: 'center', gap: FilterControl.gap },
  // Room so the last chip can scroll out from under the button.
  rowBeforeButton: { paddingRight: BUTTON_WIDTH + FADE },
  end: { position: 'absolute', right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center' },
  buttonBack: { paddingLeft: Space.xs, height: FilterControl.touchSize, justifyContent: 'center' },
});
