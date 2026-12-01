import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { FilmStrip, Image as ImageIcon } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import { sharedStyles } from './sharedStyles';

interface CreatePackCardProps {
  name: string;
  onChangeName: (name: string) => void;
  animated: boolean;
  onChangeAnimated: (animated: boolean) => void;
  onSave: () => void;
}

/** Inline form for a new pack: name + static/animated type. */
export const CreatePackCard: React.FC<CreatePackCardProps> = ({
  name,
  onChangeName,
  animated,
  onChangeAnimated,
  onSave,
}) => (
  <View style={styles.createCard}>
    <TextInput
      value={name}
      onChangeText={onChangeName}
      placeholder="Pack-Name (z. B. TikTok Memes)"
      placeholderTextColor={Colors.textMuted}
      style={sharedStyles.input}
      maxLength={32}
    />
    <View style={styles.createTypeRow}>
      <Pressable
        onPress={() => onChangeAnimated(false)}
        style={[styles.typeChip, !animated && styles.typeChipActive]}
      >
        <ImageIcon
          size={14}
          color={!animated ? Colors.accent : Colors.textSecondary}
          weight={!animated ? 'bold' : 'regular'}
        />
        <Text
          style={[styles.typeChipText, !animated && styles.typeChipTextActive]}
        >
          Bilder
        </Text>
      </Pressable>
      <Pressable
        onPress={() => onChangeAnimated(true)}
        style={[styles.typeChip, animated && styles.typeChipActive]}
      >
        <FilmStrip
          size={14}
          color={animated ? Colors.accent : Colors.textSecondary}
          weight={animated ? 'bold' : 'regular'}
        />
        <Text
          style={[styles.typeChipText, animated && styles.typeChipTextActive]}
        >
          GIFs
        </Text>
      </Pressable>
      <Pressable onPress={onSave} style={sharedStyles.saveSmallBtn}>
        <Text style={sharedStyles.saveSmallText}>Anlegen</Text>
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  createCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.sm,
  },
  createTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.elevated,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  typeChipActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  typeChipText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  typeChipTextActive: {
    color: Colors.accent,
    fontWeight: FontWeight.bold,
  },
});
