import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Text';
import { Lock, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import type { StickerPackInfo } from '../../types';
import { Card } from '../ui';
import { StatusPill } from './StatusPill';
import { sharedStyles } from './sharedStyles';
import { PressableScale } from '../../motion';

const NAME_MAX = 32;

interface PackEditViewProps {
  pack: StickerPackInfo;
  name: string;
  onChangeName: (name: string) => void;
  onCancel: () => void;
  onSave: () => void;
  onDelete: () => void;
}

/** "Pack bearbeiten": rename the pack, see its type and status, delete it. */
export const PackEditView: React.FC<PackEditViewProps> = ({
  pack,
  name,
  onChangeName,
  onCancel,
  onSave,
  onDelete,
}) => {
  const { colors } = useTheme();
  return (
    <View style={[sharedStyles.root, { backgroundColor: colors.bg }]}>
      <View style={sharedStyles.topBar}>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          style={[
            sharedStyles.pillBtn,
            styles.glass,
            { backgroundColor: colors.glass, borderColor: colors.glassBorder },
          ]}
        >
          <Text style={[sharedStyles.pillBtnText, { color: colors.textPrimary }]}>Abbrechen</Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          Pack bearbeiten
        </Text>
        <Pressable
          onPress={onSave}
          accessibilityRole="button"
          style={[sharedStyles.pillBtn, { backgroundColor: colors.accent }]}
        >
          <Text style={[sharedStyles.pillBtnText, { color: colors.accentOn }]}>Sichern</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.field}>
          <Text style={[sharedStyles.sectionLabel, { color: colors.textSecondary }]}>NAME</Text>
          <View style={[styles.inputBox, { backgroundColor: colors.card, borderColor: colors.accent }]}>
            <TextInput
              value={name}
              onChangeText={onChangeName}
              maxLength={NAME_MAX}
              autoFocus
              style={[styles.input, { color: colors.textPrimary }]}
            />
            <Text style={[styles.counter, { color: colors.textSecondary }]}>
              {name.length} / {NAME_MAX}
            </Text>
          </View>
        </View>

        <Card style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textPrimary }]}>Art</Text>
            <Text style={[styles.infoValue, { color: colors.textSecondary }]}>
              {pack.animated ? 'Animiert' : 'Statisch'}
            </Text>
            <Lock size={14} color={colors.textSecondary} weight="regular" />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.line }]} />
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: colors.textPrimary }]}>In WhatsApp</Text>
            <StatusPill active={pack.addedToWhatsApp} activeLabel="aktiv" pendingLabel="ausstehend" />
          </View>
        </Card>

        <Text style={[sharedStyles.hint, { color: colors.textSecondary }]}>
          Einen neuen Namen übernimmt WhatsApp beim nächsten Aktualisieren.
        </Text>
      </ScrollView>

      <View style={styles.footer}>
        <PressableScale
          onPress={onDelete}
          accessibilityRole="button"
          style={[
            styles.deleteBtn,
            { backgroundColor: colors.dangerSurface },
          ]}
        >
          <Trash size={18} color={colors.danger} weight="bold" />
          <Text style={[styles.deleteText, { color: colors.danger }]}>Pack löschen</Text>
        </PressableScale>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  glass: {
    borderWidth: 1,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xl,
  },
  content: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.xs,
    gap: Space.lg,
  },
  field: {
    gap: Space.xs + 2,
  },
  inputBox: {
    height: 52,
    borderRadius: Radii.lg,
    borderWidth: 2,
    paddingHorizontal: Space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: FontSize.xl,
    padding: 0,
  },
  counter: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
  },
  infoCard: {
    gap: Space.sm + 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm + 2,
  },
  infoLabel: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  infoValue: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
  },
  divider: {
    height: 1,
  },
  footer: {
    paddingHorizontal: Space.lg,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
    paddingTop: Space.md,
  },
  deleteBtn: {
    height: 52,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  deleteText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
});
