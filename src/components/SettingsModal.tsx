import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, Radii, Space } from '../theme';
import type { OverlaySettings } from '../types';

interface SettingsModalProps {
  visible: boolean;
  settings: OverlaySettings;
  onClose: () => void;
  onChangeSettings: (next: OverlaySettings) => void;
  onAddQuickTile: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  settings,
  onClose,
  onChangeSettings,
  onAddQuickTile,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>Aufnahme-Einstellungen</Text>
            <Pressable onPress={onClose} style={styles.iconBtn}>
              <Feather name="x" size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>3-2-1 Countdown vor Aufnahme</Text>
              <Text style={styles.sub}>
                Gibt dir kurz Zeit, das GIF in TikTok neu zu starten (auch an
                der Pille umschaltbar)
              </Text>
            </View>
            <Switch
              value={settings.countdownEnabled}
              onValueChange={(v) =>
                onChangeSettings({ ...settings, countdownEnabled: v })
              }
              trackColor={{ false: Colors.elevated, true: Colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>Sammel-Modus standardmäßig an</Text>
              <Text style={styles.sub}>
                Pille bleibt über TikTok offen und sammelt mehrere Shots/Clips
                in deiner Aufnahmen-Leiste
              </Text>
            </View>
            <Switch
              value={settings.collectModeEnabled}
              onValueChange={(v) =>
                onChangeSettings({ ...settings, collectModeEnabled: v })
              }
              trackColor={{ false: Colors.elevated, true: Colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.divider} />

          <Pressable onPress={onAddQuickTile} style={styles.tileBtn}>
            <Feather name="grid" size={16} color={Colors.accent} />
            <Text style={styles.tileBtnText}>
              Schnellstart-Kachel in Android-Leiste legen
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    padding: Space.lg,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: Radii.pill,
    backgroundColor: Colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  sub: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
  },
  tileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accentSurface,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    borderRadius: Radii.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  tileBtnText: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
});
