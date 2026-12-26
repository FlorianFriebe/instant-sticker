/** "Packs wiederherstellen" preview: what the backup holds and, per pack, add / replace / leave out before anything changes. */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CloudArrowDown, X } from '../../icons';
import type { RestoreChoice, RestorePreview as Preview } from '../../native/packBackup';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { STATUS_BAR_INSET } from '../PacksTab/sharedStyles';
import { SettingsSwitch } from '../Settings/SettingsSection';
import { Button, buttonsColumn, contentColumn, GlassButton, SegmentedTabs } from '../ui';
import { PageModal } from '../ui/PageModal';
import { Text } from '../ui/Text';
import { applyLabel, choicesFor, packNote, unreadableNote } from './restoreLogic';

interface RestorePreviewProps {
  preview: Preview;
  busy: boolean;
  onApply: (choices: RestoreChoice[], withSettings: boolean) => void;
  onClose: () => void;
}

export const RestorePreview: React.FC<RestorePreviewProps> = ({ preview, busy, onApply, onClose }) => {
  const { colors } = useTheme();
  const [choices, setChoices] = useState<RestoreChoice[]>(() => preview.packs.map((p) => p.choice));
  const [withSettings, setWithSettings] = useState(preview.hasSettings);
  const label = applyLabel(choices, withSettings);
  const choose = (i: number, c: RestoreChoice) => setChoices((prev) => prev.map((old, j) => (j === i ? c : old)));

  return (
    <PageModal visible onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.bg }]}>
          <View style={styles.header}>
            <GlassButton
              icon={<X size={20} color={colors.textPrimary} weight="bold" />}
              onPress={onClose}
              accessibilityLabel="Schließen"
              size={44}
            />
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Sicherung wiederherstellen</Text>
            <Text style={[styles.lead, { color: colors.textSecondary }]}>
              Noch ist nichts geändert. Wähle für jedes Pack, was passieren soll.
              {preview.skipped > 0 ? ` ${unreadableNote(preview.skipped)}` : ''}
            </Text>
            {preview.packs.map((p, i) => (
              <View key={`${i}-${p.name}`} style={[styles.pack, { backgroundColor: colors.card }]}>
                <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={[styles.note, { color: colors.textSecondary }]}>{packNote(p)}</Text>
                <SegmentedTabs
                  options={choicesFor(p.match)}
                  value={choices[i] ?? 'skip'}
                  onChange={(c) => choose(i, c)}
                  height={36}
                  inactiveTone="primary"
                />
              </View>
            ))}
            {preview.hasSettings && (
              <View style={[styles.toggle, { backgroundColor: colors.card }]}>
                <View style={styles.toggleText}>
                  <Text style={[styles.name, { color: colors.textPrimary }]}>Einstellungen übernehmen</Text>
                  <Text style={[styles.note, { color: colors.textSecondary }]}>
                    Mein Stil, Farbfelder, Dein Name, Sticker-Magnet und Aussehen
                  </Text>
                </View>
                <SettingsSwitch value={withSettings} onChange={setWithSettings} accessibilityLabel="Einstellungen übernehmen" />
              </View>
            )}
          </ScrollView>
          <View style={styles.footer}>
            <Button
              label={label ?? 'Nichts ausgewählt'}
              icon={<CloudArrowDown size={20} color={colors.accentOn} weight="bold" />}
              onPress={() => onApply(choices, withSettings)}
              loading={busy}
              disabled={busy || label === null}
            />
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </PageModal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    ...contentColumn,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.xl,
    paddingBottom: Space.md,
    flexDirection: 'row',
  },
  content: { ...contentColumn, paddingHorizontal: Space.lg, paddingBottom: Space.lg, gap: Space.sm + 2 },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.headline },
  lead: { fontFamily: Fonts.regular, fontSize: FontSize.md, marginBottom: Space.sm },
  pack: { borderRadius: Radii.xl, padding: Space.md, gap: Space.sm },
  name: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  note: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.md,
    paddingHorizontal: Space.md + 2,
    borderRadius: Radii.xl,
  },
  toggleText: { flex: 1, gap: Space.xs },
  footer: { ...buttonsColumn, paddingHorizontal: Space.lg, paddingBottom: Space.xl + 4 },
});
