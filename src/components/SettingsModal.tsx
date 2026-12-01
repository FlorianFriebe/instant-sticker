import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SquaresFour, X } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../theme';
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
            <Text style={styles.title}>Sticker-Fang-Einstellungen</Text>
            <Pressable onPress={onClose} style={styles.iconBtn}>
              <X size={18} color={Colors.textSecondary} weight="regular" />
            </Pressable>
          </View>

          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>Sofort automatisch im Editor öffnen</Text>
              <Text style={styles.sub}>
                Öffnet neue Screenshots & Bildschirmaufnahmen direkt zum
                Zuschneiden. Wenn aus, erscheint eine dezente Benachrichtigung
                und die Aufnahme landet in deiner Inbox.
              </Text>
            </View>
            <Switch
              value={settings.autoOpenEnabled}
              onValueChange={(v) =>
                onChangeSettings({ ...settings, autoOpenEnabled: v })
              }
              trackColor={{ false: Colors.elevated, true: Colors.accent }}
              thumbColor={Colors.white}
            />
          </View>

          <View style={styles.divider} />

          <Pressable onPress={onAddQuickTile} style={styles.tileBtn}>
            <SquaresFour size={17} color={Colors.accent} weight="bold" />
            <Text style={styles.tileBtnText}>
              „Sticker-Fang“ in Schnellstartleiste legen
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
    backgroundColor: Colors.backdrop,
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
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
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
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  sub: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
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
    gap: Space.sm,
    backgroundColor: Colors.accentSurface,
    borderWidth: 1,
    borderColor: Colors.accentBorder,
    borderRadius: Radii.md,
    paddingVertical: 11,
    paddingHorizontal: Space.md,
  },
  tileBtnText: {
    color: Colors.accent,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
});
