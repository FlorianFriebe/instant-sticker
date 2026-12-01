import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, ArrowRight } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';

interface EditorTopBarProps {
  badgeLabel: string;
  onBack: () => void;
  onPreview: () => void;
}

export const EditorTopBar: React.FC<EditorTopBarProps> = ({
  badgeLabel,
  onBack,
  onPreview,
}) => (
  <View style={styles.topBar}>
    <Pressable onPress={onBack} style={styles.backBtn}>
      <ArrowLeft size={18} color={Colors.textPrimary} weight="regular" />
      <Text style={styles.backText}>Zurück</Text>
    </Pressable>

    <View style={styles.centerBadge}>
      <Text style={styles.centerBadgeText}>{badgeLabel}</Text>
    </View>

    <Pressable onPress={onPreview} style={styles.nextCta}>
      <Text style={styles.nextCtaText}>Vorschau</Text>
      <ArrowRight size={15} color={Colors.accentOn} weight="bold" />
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: Space.xs,
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
  },
  centerBadge: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
  },
  centerBadgeText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  nextCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
  },
  nextCtaText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.heavy,
  },
});
