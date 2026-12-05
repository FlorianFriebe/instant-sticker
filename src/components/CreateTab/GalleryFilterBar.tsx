import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ArrowDown, SlidersHorizontal } from 'phosphor-react-native';
import { glide, PressableScale, usePagerGesture } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import type { GalleryFilter } from '../../types';
import { Chip } from '../ui';
import { FILTERS } from './galleryLayout';

const CHIP_HEIGHT = 34;
const ICON = 18;
const DOT = 8;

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
        contentContainerStyle={styles.row}
      >
        {FILTERS.map((f) => (
          <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => onSelectFilter(f.id)} />
        ))}
        {onOpenFilters ? null : (
          <Chip
            label={sortAsc ? 'Älteste' : 'Neueste'}
            onPress={onToggleSort}
            icon={
              <Animated.View style={arrowStyle}>
                <ArrowDown size={14} color={colors.textSecondary} weight="regular" />
              </Animated.View>
            }
          />
        )}
      </ScrollView>
      {onOpenFilters ? (
        <PressableScale
          onPress={onOpenFilters}
          accessibilityRole="button"
          accessibilityLabel={filtersActive ? 'Filter (aktiv)' : 'Filter'}
          style={[styles.button, { backgroundColor: filtersActive ? colors.inverse : colors.card }]}
        >
          <SlidersHorizontal size={ICON} color={filtersActive ? colors.inverseText : colors.textPrimary} weight="regular" />
          {filtersActive ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
        </PressableScale>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  chips: { flex: 1 },
  row: { gap: Space.xs + 2 },
  button: {
    width: CHIP_HEIGHT + Space.sm,
    height: CHIP_HEIGHT,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: Space.xs,
    right: Space.sm,
    width: DOT,
    height: DOT,
    borderRadius: Radii.pill,
  },
});
