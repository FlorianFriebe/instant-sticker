import React from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, View } from 'react-native';
import { ArrowSquareOut, Bug, CloudArrowDown, CloudArrowUp, CaretLeft, CaretRight, CircleHalf, Lightning, Moon, ShieldCheck, SquaresFour, Sun, Vibrate } from 'phosphor-react-native';
import { toggleHaptic, useHapticsSetting } from '../motion';
import { useTheme, type AppearanceMode } from '../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../theme';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { OverlaySettings } from '../types';
import { Card, GlassButton, SegmentedTabs, type SegmentOption } from './ui';
import { useCrashLogStatus } from './useCrashLogStatus';
import { usePackBackup } from './usePackBackup';

const PRIVACY_URL = 'https://github.com/FlorianFriebe/instant-sticker/wiki/Datenschutz';

/** The modal draws edge-to-edge behind the Android status bar; keep the header below it. */
const STATUS_BAR_INSET = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

interface SettingsModalProps {
  visible: boolean;
  settings: OverlaySettings;
  onClose: () => void;
  onChangeSettings: (next: OverlaySettings) => void;
  onAddQuickTile: () => void;
  /** Packs were restored from a backup: reload the pack list. */
  onPacksRestored: () => void;
}

interface SettingsRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  right: React.ReactNode;
  onPress?: () => void;
}

/** One row in a settings card: icon tile, title + subtitle, control on the right. */
const SettingsRow: React.FC<SettingsRowProps> = ({ icon, title, subtitle, right, onPress }) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.segment }]}>{icon}</View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
      {right}
    </Pressable>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  settings,
  onClose,
  onChangeSettings,
  onAddQuickTile,
  onPacksRestored,
}) => {
  const { colors, mode, setMode } = useTheme();
  const [hapticsOn, setHapticsOn] = useHapticsSetting();
  const crashLog = useCrashLogStatus(visible);
  const backup = usePackBackup(onPacksRestored);
  const crashSubtitle =
    crashLog.status.count === 0
      ? 'Kein Absturz gespeichert.'
      : `${crashLog.status.count === 1 ? '1 Bericht' : `${crashLog.status.count} Berichte`} auf deinem Handy. Wird nur gesendet, wenn du ihn teilst.`;
  const iconColor = colors.textPrimary;
  const appearanceOptions: SegmentOption<AppearanceMode>[] = [
    { value: 'system', label: 'System', icon: <CircleHalf size={14} color={iconColor} weight="bold" /> },
    { value: 'light', label: 'Hell', icon: <Sun size={14} color={iconColor} weight="bold" /> },
    { value: 'dark', label: 'Dunkel', icon: <Moon size={14} color={iconColor} weight="bold" /> },
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.bg }]}>
          <View style={styles.header}>
            <GlassButton
              icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
              onPress={onClose}
              accessibilityLabel="Zurück"
              size={44}
            />
            <Text style={[styles.title, { color: colors.textPrimary }]}>Einstellungen</Text>
          </View>

          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>DESIGN</Text>
              <Card style={styles.card}>
                <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Erscheinungsbild</Text>
                <SegmentedTabs options={appearanceOptions} value={mode} onChange={setMode} height={36} />
              </Card>
              <Card style={styles.listCard}>
                <SettingsRow
                  icon={<Vibrate size={18} color={iconColor} weight="bold" />}
                  title="Vibration"
                  subtitle="Dezentes Feedback beim Ziehen, Einrasten und Speichern."
                  right={
                    <Switch
                      value={hapticsOn}
                      onValueChange={setHapticsOn}
                      trackColor={{ false: colors.segment, true: colors.accent }}
                      thumbColor={Brand.white}
                    />
                  }
                />
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>STICKER-FANG</Text>
              <Card style={styles.listCard}>
                <SettingsRow
                  icon={<Lightning size={18} color={iconColor} weight="bold" />}
                  title="Sofort im Editor öffnen"
                  subtitle="Wenn aus: dezente Mitteilung, die Aufnahme landet in deiner Inbox."
                  right={
                    <Switch
                      value={settings.autoOpenEnabled}
                      onValueChange={(v) => {
                      toggleHaptic(v);
                      onChangeSettings({ ...settings, autoOpenEnabled: v });
                    }}
                      trackColor={{ false: colors.segment, true: colors.accent }}
                      thumbColor={Brand.white}
                    />
                  }
                />
                <View style={[styles.divider, { backgroundColor: colors.line }]} />
                <SettingsRow
                  icon={<SquaresFour size={18} color={iconColor} weight="bold" />}
                  title="In Schnellstartleiste legen"
                  subtitle="Sticker-Fang per Kachel ein- und ausschalten."
                  right={<CaretRight size={16} color={colors.textSecondary} weight="bold" />}
                  onPress={onAddQuickTile}
                />
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>PACKS</Text>
              <Card style={styles.listCard}>
                <SettingsRow
                  icon={<CloudArrowUp size={18} color={iconColor} weight="bold" />}
                  title="Alle Packs sichern"
                  subtitle={backup.busy === 'export' ? 'Wird gesichert …' : 'Eine Datei mit allen Packs, z. B. für Google Drive oder ein neues Handy.'}
                  right={<CaretRight size={16} color={colors.textSecondary} weight="bold" />}
                  onPress={backup.busy ? undefined : () => void backup.exportAll()}
                />
                <View style={[styles.divider, { backgroundColor: colors.line }]} />
                <SettingsRow
                  icon={<CloudArrowDown size={18} color={iconColor} weight="bold" />}
                  title="Packs wiederherstellen"
                  subtitle={backup.busy === 'import' ? 'Wird wiederhergestellt …' : 'Sicherung oder Pack-Datei wählen. Kommt als neue Packs dazu.'}
                  right={<CaretRight size={16} color={colors.textSecondary} weight="bold" />}
                  onPress={backup.busy ? undefined : () => void backup.restore()}
                />
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>HILFE</Text>
              <Card style={styles.listCard}>
                <SettingsRow
                  icon={<Bug size={18} color={iconColor} weight="bold" />}
                  title="Fehlerbericht senden"
                  subtitle={crashSubtitle}
                  right={<CaretRight size={16} color={colors.textSecondary} weight="bold" />}
                  onPress={crashLog.status.count > 0 ? () => void crashLog.share() : undefined}
                />
                <View style={[styles.divider, { backgroundColor: colors.line }]} />
                <SettingsRow
                  icon={<ShieldCheck size={18} color={iconColor} weight="bold" />}
                  title="Datenschutz"
                  subtitle="Kein Konto, kein Tracking. Deine Bilder bleiben auf dem Handy."
                  right={<ArrowSquareOut size={16} color={colors.textSecondary} weight="bold" />}
                  onPress={() => void Linking.openURL(PRIVACY_URL).catch(() => {})}
                />
              </Card>
            </View>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.md,
  },
  title: {
    flex: 1,
    marginLeft: Space.xs,
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.5,
  },
  content: {
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
    gap: Space.lg,
  },
  section: {
    gap: Space.xs + 2,
  },
  sectionLabel: {
    paddingHorizontal: Space.xs,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    letterSpacing: 0.5,
  },
  card: {
    gap: Space.sm + 2,
  },
  listCard: {
    paddingVertical: Space.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.md,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: Space.xxs,
  },
  rowTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  rowSub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.35,
  },
  divider: {
    height: 1,
  },
});
