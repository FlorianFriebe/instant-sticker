import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { formStyles } from './formStyles';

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

/** "Ziel-Pack" chips with inline "+ Neues Pack" form. */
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
}) => (
  <>
    <View style={styles.sectionHeader}>
      <Text style={formStyles.label}>Ziel-Pack</Text>
      <Pressable onPress={onToggleCreating}>
        <Text style={styles.linkText}>
          {creatingPack ? 'Abbrechen' : '+ Neues Pack'}
        </Text>
      </Pressable>
    </View>

    {creatingPack && (
      <View style={styles.createRow}>
        <TextInput
          value={newPackName}
          onChangeText={onChangeNewPackName}
          placeholder="Pack-Name…"
          placeholderTextColor={Colors.textMuted}
          style={styles.input}
          maxLength={32}
          autoFocus
        />
        <Pressable onPress={onCreate} style={styles.createOkBtn}>
          <Text style={styles.createOkText}>Anlegen</Text>
        </Pressable>
      </View>
    )}

    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.packChips}
    >
      {packs.length === 0 ? (
        <View style={[styles.packChip, styles.packChipActive]}>
          <Text style={[styles.packChipText, styles.packChipTextActive]}>
            {isAnimated ? 'Schnell-GIFs (neu)' : 'Schnell-Sticker (neu)'}
          </Text>
        </View>
      ) : (
        packs.map((p) => {
          const active = selectedPackId === p.identifier;
          return (
            <Pressable
              key={p.identifier}
              onPress={() => onSelectPack(p.identifier)}
              style={[styles.packChip, active && styles.packChipActive]}
            >
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: p.addedToWhatsApp
                      ? Colors.accent
                      : Colors.warning,
                  },
                ]}
              />
              <Text
                style={[styles.packChipText, active && styles.packChipTextActive]}
              >
                {p.name} ({p.realStickerCount}/30)
              </Text>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  </>
);

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkText: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  createRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.bg,
    color: Colors.textPrimary,
    borderRadius: Radii.md,
    paddingHorizontal: Space.md,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: FontSize.body,
  },
  createOkBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    justifyContent: 'center',
  },
  createOkText: {
    color: Colors.accentOn,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  packChips: {
    gap: Space.sm,
  },
  packChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.elevated,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  packChipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  packChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.semibold,
  },
  packChipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
