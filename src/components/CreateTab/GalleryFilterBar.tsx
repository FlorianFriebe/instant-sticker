import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowDown, ArrowUp } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { GalleryFilter } from '../../types';
import { FILTERS } from './galleryLayout';

interface GalleryFilterBarProps {
  filter: GalleryFilter;
  onSelectFilter: (filter: GalleryFilter) => void;
  sortAsc: boolean;
  onToggleSort: () => void;
}

export const GalleryFilterBar: React.FC<GalleryFilterBarProps> = ({
  filter,
  onSelectFilter,
  sortAsc,
  onToggleSort,
}) => (
  <View style={styles.filterBar}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterChips}
    >
      {FILTERS.map((f) => {
        const active = filter === f.id;
        return (
          <Pressable
            key={f.id}
            onPress={() => onSelectFilter(f.id)}
            style={[styles.filterChip, active && styles.filterChipActive]}
          >
            <Text
              style={[
                styles.filterChipText,
                active && styles.filterChipTextActive,
              ]}
            >
              {f.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>

    <Pressable onPress={onToggleSort} style={styles.sortBtn}>
      {sortAsc ? (
        <ArrowUp size={13} color={Colors.textSecondary} weight="regular" />
      ) : (
        <ArrowDown size={13} color={Colors.textSecondary} weight="regular" />
      )}
      <Text style={styles.sortBtnText}>{sortAsc ? 'Älteste' : 'Neueste'}</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  filterChips: {
    gap: 6,
    paddingRight: Space.xs,
  },
  filterChip: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Space.md,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  filterChipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  filterChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  filterChipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  sortBtnText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
});
