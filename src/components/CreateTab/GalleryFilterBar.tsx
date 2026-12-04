import React from 'react';
import { StyleSheet } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ArrowDown, ArrowUp } from 'phosphor-react-native';
import { usePagerGesture } from '../../motion';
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
  const SortIcon = sortAsc ? ArrowUp : ArrowDown;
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
        icon={<SortIcon size={14} color={colors.textSecondary} weight="regular" />}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: { gap: Space.xs + 2 },
});
