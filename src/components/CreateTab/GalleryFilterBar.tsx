import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { StyleSheet } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ArrowDown } from 'phosphor-react-native';
import { glide, usePagerGesture } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import type { GalleryFilter } from '../../types';
import { Chip } from '../ui';
import { FILTERS } from './galleryLayout';

interface GalleryFilterBarProps {
  filter: GalleryFilter;
  onSelectFilter: (filter: GalleryFilter) => void;
  sortAsc: boolean;
  onToggleSort: () => void;
}

/** Filter chips plus the sort toggle, scrolling horizontally. */
export const GalleryFilterBar: React.FC<GalleryFilterBarProps> = ({
  filter,
  onSelectFilter,
  sortAsc,
  onToggleSort,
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
    <ScrollView
      horizontal
      block={pagerGesture}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {FILTERS.map((f) => (
        <Chip
          key={f.id}
          label={f.label}
          selected={filter === f.id}
          onPress={() => onSelectFilter(f.id)}
        />
      ))}
      <Chip
        label={sortAsc ? 'Älteste' : 'Neueste'}
        onPress={onToggleSort}
        icon={
          <Animated.View style={arrowStyle}>
            <ArrowDown size={14} color={colors.textSecondary} weight="regular" />
          </Animated.View>
        }
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { gap: Space.xs + 2 },
});
