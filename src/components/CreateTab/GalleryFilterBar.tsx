import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ArrowDown, CalendarBlank } from 'phosphor-react-native';
import { glide, usePagerGesture } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import type { GalleryFilter } from '../../types';
import { Chip } from '../ui';
import { FILTERS } from './galleryLayout';
import { DATE_CHIPS, type DateChoice, labelOf, sameChoice } from './galleryDates';

interface GalleryFilterBarProps {
  filter: GalleryFilter;
  onSelectFilter: (filter: GalleryFilter) => void;
  sortAsc: boolean;
  onToggleSort: () => void;
  /** Time-range row; left out (e.g. in the picker sheet) it is not shown. */
  date?: DateChoice;
  onSelectDate?: (date: DateChoice) => void;
  /** "Zeitraum …": the sheet with more ranges, months and the kind of media. */
  onOpenDates?: () => void;
}

/** Two rows of chips, scrolling sideways: kind of media plus sort, and the time range. */
export const GalleryFilterBar: React.FC<GalleryFilterBarProps> = ({
  filter,
  onSelectFilter,
  sortAsc,
  onToggleSort,
  date,
  onSelectDate,
  onOpenDates,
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
  // A range picked in the sheet (Gestern, a month …) shows on the last chip.
  const fromSheet = date != null && !DATE_CHIPS.some((c) => sameChoice(date, { kind: c.kind }));
  return (
    <View style={styles.rows}>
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
      {date ? (
        <ScrollView
          horizontal
          block={pagerGesture}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {DATE_CHIPS.map((c) => (
            <Chip
              key={c.kind}
              label={c.label}
              selected={sameChoice(date, { kind: c.kind })}
              onPress={() => onSelectDate?.({ kind: c.kind })}
            />
          ))}
          <Chip
            label={fromSheet ? labelOf(date) : 'Zeitraum …'}
            selected={fromSheet}
            onPress={onOpenDates}
            icon={<CalendarBlank size={14} color={fromSheet ? colors.inverseText : colors.textSecondary} weight="regular" />}
          />
        </ScrollView>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  rows: { gap: Space.sm },
  row: { gap: Space.xs + 2 },
});
