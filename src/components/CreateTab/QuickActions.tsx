import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Broadcast, FolderOpen } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';

interface QuickActionsProps {
  watcherRunning: boolean;
  onToggleWatcher: () => void;
  onOpenSystemPicker: () => void;
}

/** "Sticker-Fang" toggle card + "Dateien" system picker card. */
export const QuickActions: React.FC<QuickActionsProps> = ({
  watcherRunning,
  onToggleWatcher,
  onOpenSystemPicker,
}) => (
  <View style={styles.quickRow}>
    <Pressable
      onPress={onToggleWatcher}
      style={({ pressed }) => [
        styles.primaryActionCard,
        watcherRunning && styles.primaryActionCardActive,
        pressed && { opacity: 0.88 },
      ]}
    >
      <View
        style={[
          styles.primaryIconBadge,
          !watcherRunning && styles.primaryIconBadgeOff,
        ]}
      >
        <Broadcast
          size={17}
          color={watcherRunning ? Colors.accentOn : Colors.textSecondary}
          weight={watcherRunning ? 'fill' : 'regular'}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.primaryActionTitle}>
          {watcherRunning ? 'Sticker-Fang · Aktiv' : 'Sticker-Fang'}
        </Text>
        <Text style={styles.primaryActionSub} numberOfLines={1}>
          {watcherRunning
            ? 'Erkennt Screenshots & Aufnahmen'
            : 'Tippen — fängt native Screenshots'}
        </Text>
      </View>
    </Pressable>

    <Pressable
      onPress={onOpenSystemPicker}
      style={({ pressed }) => [
        styles.secondaryActionCard,
        pressed && { opacity: 0.85 },
      ]}
    >
      <FolderOpen size={17} color={Colors.textSecondary} weight="regular" />
      <Text style={styles.secondaryActionText}>Dateien</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  primaryActionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Space.md,
  },
  primaryActionCardActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  primaryIconBadge: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryIconBadgeOff: {
    backgroundColor: Colors.elevated,
  },
  primaryActionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
  },
  primaryActionSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginTop: 1,
  },
  secondaryActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  secondaryActionText: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.semibold,
  },
});
