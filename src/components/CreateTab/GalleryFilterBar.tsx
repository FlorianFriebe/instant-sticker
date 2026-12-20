import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ArrowDown } from '../../icons';
import { glide, usePagerGesture } from '../../motion';
import { FilterControl } from '../../theme';
import type { GalleryFilter } from '../../types';
import { Chip } from '../ui';
import { FILTER_BAR_END_INSET, FilterBarEnd } from '../ui/FilterBarEnd';
import { FILTERS } from './galleryLayout';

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
        <FilterBarEnd label={filtersActive ? 'Filter (aktiv)' : 'Filter'}
          active={filtersActive} onPress={onOpenFilters} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  chips: { flex: 1 },
  row: { minHeight: FilterControl.touchSize, alignItems: 'center', gap: FilterControl.gap },
  // Room so the last chip can scroll out from under the button.
  rowBeforeButton: { paddingRight: FILTER_BAR_END_INSET },
});
