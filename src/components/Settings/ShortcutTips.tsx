/** Manufacturer-specific shortcuts for opening the app or starting the Sticker-Magnet. */
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Lightning } from '../../icons';
import { WaStickerBridge } from '../../native/waSticker';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { SegmentedTabs, EditorButton } from '../ui';
import { Text } from '../ui/Text';
import { SettingsSection } from './SettingsSection';
import { PressableScale } from '../../motion';

interface Tip {
  title: string;
  steps: string[];
  settings?: string;
}

const TIPS: Record<string, Tip[]> = {
  Samsung: [
    { title: 'Seitentaste 2× drücken', steps: ['Einstellungen › Erweiterte Funktionen › Seitentaste öffnen.', 'Zweimal drücken aktivieren und App öffnen wählen.', 'Instant Sticker auswählen.'], settings: 'android.settings.SETTINGS' },
    { title: 'Rückseite antippen', steps: ['Good Lock aus dem Galaxy Store öffnen und RegiStar installieren.', 'Back-Tap Action aktivieren.', 'Doppel- oder Dreifachtipp auf Instant Sticker legen.'] },
    { title: 'Modi und Routinen', steps: ['Eine Routine mit dem gewünschten Auslöser erstellen.', 'Als Aktion eine App-Aktion wählen.', 'Instant Sticker › Sticker-Magnet an/aus auswählen.'] },
  ],
  'Google Pixel': [
    { title: 'Schnelles Tippen', steps: ['Einstellungen › System › Gesten › Schnelles Tippen öffnen.', 'Schnelles Tippen aktivieren und App öffnen wählen.', 'Instant Sticker auswählen.'], settings: 'android.settings.GESTURE_SETTINGS' },
  ],
  'Xiaomi / Redmi / POCO': [
    { title: 'Rückseite antippen', steps: ['Einstellungen nach Gesten-Kurzbefehlen durchsuchen.', 'Rückseite antippen öffnen, falls vorhanden.', 'Wenn App öffnen angeboten wird, Instant Sticker auswählen.'], settings: 'android.settings.SETTINGS' },
  ],
  'OnePlus / Oppo': [
    { title: 'Gesten bei ausgeschaltetem Bildschirm', steps: ['Einstellungen › Gesten und Bewegungen öffnen (je nach Version unter Systemeinstellungen oder Tasten und Gesten).', 'Gesten bei ausgeschaltetem Bildschirm aktivieren.', 'Eine freie Geste zum Öffnen von Instant Sticker wählen, sofern unterstützt.'], settings: 'android.settings.SETTINGS' },
  ],
  Motorola: [
    { title: 'Schnelles Tippen', steps: ['Moto-App › Gesten › Schnelles Tippen (Quick Launch) öffnen.', 'Doppeltippen auf die Rückseite aktivieren.', 'Falls App öffnen angeboten wird, Instant Sticker auswählen.'], settings: 'android.settings.SETTINGS' },
  ],
};

const UNIVERSAL: Tip[] = [
  { title: 'Kachel im Schnellstart', steps: ['Schnelleinstellungen zweimal herunterziehen und bearbeiten.', 'Sticker-Magnet hinzufügen.', 'Mit einem Tipp den Magnet starten oder stoppen.'] },
  { title: 'Widget auf dem Startbildschirm', steps: ['Freie Stelle auf dem Startbildschirm halten.', 'Widgets › Instant Sticker wählen.', 'Sticker-Magnet-Widget auf den Startbildschirm ziehen.'] },
  { title: 'App-Symbol lange drücken', steps: ['Instant-Sticker-Symbol auf dem Startbildschirm halten.', 'Sticker-Magnet an/aus wählen.'] },
];

export function manufacturerName(raw: string): string {
  const name = (raw ?? "").toLowerCase();
  if (name.includes('samsung')) return 'Samsung';
  if (name.includes('google')) return 'Google Pixel';
  if (['xiaomi', 'redmi', 'poco'].some((v) => name.includes(v))) return 'Xiaomi / Redmi / POCO';
  if (['oneplus', 'oppo'].some((v) => name.includes(v))) return 'OnePlus / Oppo';
  if (name.includes('motorola')) return 'Motorola';
  return raw || 'Handy';
}

function useManufacturer() {
  const [name, setName] = useState('Handy');
  useEffect(() => {
    let active = true;
    WaStickerBridge.getManufacturer().then((raw) => {
      if (active) setName(manufacturerName(raw));
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  return name;
}

function openSettings(action: string) {
  void Linking.sendIntent(action).catch(() => Linking.sendIntent('android.settings.SETTINGS')).catch(() => undefined);
}

export function ShortcutTipCard({ onOpen }: { onOpen: () => void }) {
  const { colors } = useTheme();
  const name = useManufacturer();
  const tip = TIPS[name]?.[0] ?? UNIVERSAL[0]!;
  return (
    <PressableScale onPress={onOpen} accessibilityRole="button" style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.row}>
        <Lightning size={20} color={colors.accent} weight="fill" />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Profi-Tipp für dein {name}</Text>
        <Text style={[styles.title, { color: colors.accent }]}>Alle</Text>
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{tip.title}</Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>{tip.steps[0]}</Text>
    </PressableScale>
  );
}

function TipSection({ name, tips }: { name: string; tips: Tip[] }) {
  const { colors } = useTheme();
  return (
    <SettingsSection label={name}>
      {tips.map((tip) => (
        <View key={tip.title} style={styles.card}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{tip.title}</Text>
          {tip.steps.map((step, index) => (
            <Text key={step} style={[styles.body, { color: colors.textSecondary }]}>{index + 1}. {step}</Text>
          ))}
          {tip.settings && <EditorButton label="Einstellungen öffnen" onPress={() => openSettings(tip.settings!)} />}
        </View>
      ))}
    </SettingsSection>
  );
}

export function ShortcutTips() {
  const name = useManufacturer();
  const [tab, setTab] = useState<'mine' | 'other'>('mine');
  return (
    <>
      <SegmentedTabs
        shape="control"
        value={tab}
        onChange={setTab}
        options={[{ value: 'mine', label: `Dein Handy: ${name}` }, { value: 'other', label: 'Andere' }]}
      />
      {tab === 'mine' && TIPS[name] && <TipSection name={name} tips={TIPS[name]} />}
      {tab === 'other' && Object.entries(TIPS).filter(([brand]) => brand !== name).map(([brand, tips]) => (
        <TipSection key={brand} name={brand} tips={tips} />
      ))}
      <TipSection name="Für alle Handys" tips={UNIVERSAL} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { padding: Space.md, gap: Space.sm, borderRadius: Radii.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.md, flexShrink: 1 },
  body: { fontFamily: Fonts.regular, fontSize: FontSize.body },
});
