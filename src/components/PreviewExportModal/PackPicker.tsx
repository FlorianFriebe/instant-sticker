import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Text';
import { Plus, X } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { Button } from '../ui';
import { PackCard } from './PackCard';

interface PackPickerProps {
  /** Packs of the same type (static/animated) as the sticker. */
  packs: StickerPackInfo[];
  isAnimated: boolean;
  selectedPackId: string | null;
  onSelectPack: (packId: string) => void;
  creatingPack: boolean;
  onToggleCreating: () => void;
  newPackName: string;
  onChangeNewPackName: (name: string) => void;
  onCreate: () => void;
}

/** "Ziel-Pack" cards with an inline "Neues Pack" form. */
export const PackPicker: React.FC<PackPickerProps> = ({
  packs,
  isAnimated,
  selectedPackId,
  onSelectPack,
  creatingPack,
  onToggleCreating,
  newPackName,
  onChangeNewPackName,
  onCreate,
}) => {
  const { colors } = useTheme();
  return (
    <>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>Ziel-Pack</Text>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {isAnimated ? 'nur animierte Packs' : 'nur statische Packs'}
        </Text>
      </View>

      {creatingPack && (
        <View style={styles.createRow}>
          <TextInput
            value={newPackName}
            onChangeText={onChangeNewPackName}
            placeholder="Pack-Name"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { backgroundColor: colors.segment, color: colors.textPrimary }]}
            maxLength={32}
            autoFocus
          />
          <Button label="Anlegen" onPress={onCreate} height={40} />
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cards}
      >
        {packs.length === 0 ? (
          <PackCard
            name={isAnimated ? 'Schnell-GIFs' : 'Schnell-Sticker'}
            subtitle="neu"
            stickers={[]}
            selected
          />
        ) : (
          packs.map((p) => (
            <PackCard
              key={p.identifier}
              name={p.name}
              subtitle={`${p.realStickerCount} von 30`}
              stickers={p.stickers}
              selected={selectedPackId === p.identifier}
              onPress={() => onSelectPack(p.identifier)}
            />
          ))
        )}
        <Pressable
          onPress={onToggleCreating}
          accessibilityRole="button"
          style={[styles.newCard, { borderColor: colors.handle }]}
        >
          {creatingPack ? (
            <X size={20} color={colors.textSecondary} weight="bold" />
          ) : (
            <Plus size={20} color={colors.textSecondary} weight="bold" />
          )}
          <Text style={[styles.newText, { color: colors.textSecondary }]}>
            {creatingPack ? 'Abbrechen' : 'Neues Pack'}
          </Text>
        </Pressable>
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.body,
  },
  hint: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.body,
  },
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  input: {
    flex: 1,
    height: 40,
    borderRadius: Radii.pill,
    paddingHorizontal: Space.lg,
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
  },
  cards: {
    gap: Space.sm,
  },
  newCard: {
    width: 96,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs + 2,
  },
  newText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
});
