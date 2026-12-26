/** Manufacturer-specific shortcuts for opening the app or starting the Sticker-Magnet. */
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { CaretDown, CaretRight } from '../../icons';
import { WaStickerBridge } from '../../native/waSticker';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { PressableScale } from '../../motion';
import { SegmentedTabs, EditorButton } from '../ui';
import { Text } from '../ui/Text';
import { SettingsDivider, SettingsSection } from './SettingsSection';

interface Tip {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  settings?: boolean;
  availability?: string;
}

// Manufacturer documentation: menus and available actions can vary by version, model and region.
// Samsung: https://www.samsung.com/my/support/mobile-devices/how-to-customise-the-side-button-with-new-features-on-your-galaxy-phone-and-tablet/
// RegiStar: https://galaxystore.samsung.com/detail/com.samsung.android.app.galaxyregistry?cntyCd=DEU
// Routines: https://www.samsung.com/ie/support/mobile-devices/how-to-use-routines-on-your-samsung-galaxy-device/
// Pixel: https://support.google.com/pixelphone/answer/7443425
// Xiaomi: https://www.mi.com/global/support/faq/details/KA-728047/
// OnePlus: https://service.oneplus.com/content/dam/support/user-manuals/en/OnePlus_Open_User_Manual_EN.pdf
// Motorola: https://help.motorola.com/hc/3454/15/global/en-us/T0943956357.html
const TIPS: Record<string, Tip[]> = {
  Samsung: [
    { id: 'samsung-side', title: 'App mit der Seitentaste öffnen', summary: 'Zweimal auf die Seitentaste drücken.', steps: [
      'Öffne Einstellungen → Erweiterte Funktionen → Seitentaste.',
      'Wähle Zweimal drücken und, falls angezeigt, App öffnen.',
      'Wähle Instant Sticker aus der App-Liste.',
    ], settings: true, availability: 'Bezeichnungen und verfügbare Aktionen hängen von deiner One-UI-Version ab.' },
    { id: 'samsung-back', title: 'App durch Antippen der Rückseite öffnen', summary: 'Mit RegiStar auf unterstützten Galaxy-Geräten.', steps: [
      'Öffne RegiStar in Good Lock, sofern es auf deinem Gerät verfügbar ist.',
      'Aktiviere Back-Tap Action und wähle Doppel- oder Dreifachtipp.',
      'Falls App öffnen angeboten wird, wähle Instant Sticker.',
    ], availability: 'Nicht auf allen Galaxy-Modellen verfügbar. Die Kachel in den Schnelleinstellungen funktioniert ohne RegiStar.' },
    { id: 'samsung-routine', title: 'Sticker-Magnet automatisch schalten', summary: 'Eine Routine mit einem eigenen Auslöser erstellen.', steps: [
      'Öffne Modi und Routinen → Routinen und erstelle eine Routine.',
      'Lege unter Wenn den Auslöser fest.',
      'Suche unter Dann nach den Aktionen von Instant Sticker. Wähle Sticker-Magnet an oder aus, sofern angezeigt, und speichere.',
    ], settings: true, availability: 'Je nach One UI und App-Version sind unterschiedliche Aktionen verfügbar.' },
  ],
  'Google Pixel': [
    { id: 'pixel-back', title: 'App mit Schnellem Tippen öffnen', summary: 'Zweimal auf die Rückseite tippen.', steps: [
      'Öffne Einstellungen → System → Gesten → Schnelles Tippen.',
      'Aktiviere die Geste und wähle App öffnen.',
      'Öffne die App-Auswahl neben dieser Aktion und wähle Instant Sticker.',
    ], settings: true, availability: 'Auf unterstützten Pixel-Modellen ab Pixel 4a (5G) verfügbar.' },
  ],
  'Xiaomi / Redmi / POCO': [
    { id: 'xiaomi-back', title: 'Rückseiten-Geste prüfen', summary: 'Nur wenn dein Modell App-Kurzbefehle unterstützt.', steps: [
      'Suche in den Einstellungen nach Gesten-Kurzbefehlen.',
      'Prüfe, ob die Geste für die Rückseite verfügbar ist.',
      'Falls sich eine beliebige App zuweisen lässt, wähle Instant Sticker.',
    ], settings: true, availability: 'Viele Modelle bieten nur festgelegte Systemaktionen. Nutze sonst die Kachel in den Schnelleinstellungen oder das Widget.' },
  ],
  'OnePlus / Oppo': [
    { id: 'oneplus-gesture', title: 'App per Bildschirm-Geste öffnen', summary: 'Eine Geste bei ausgeschaltetem Display zuweisen.', steps: [
      'Suche in den Einstellungen nach Gesten bei ausgeschaltetem Bildschirm.',
      'Aktiviere die Gesten und prüfe, ob eigene App-Aktionen angeboten werden.',
      'Wähle eine freie Geste und Instant Sticker, falls unterstützt.',
    ], settings: true, availability: 'Die Menüpfade unterscheiden sich nach OxygenOS, ColorOS und Gerätemodell.' },
  ],
  Motorola: [
    { id: 'moto-back', title: 'App per Doppeltipp öffnen', summary: 'Die Rückseite zweimal antippen.', steps: [
      'Öffne Einstellungen → Gesten oder die Gesten in der Moto-App.',
      'Aktiviere Quick Launch (Schnellstart oder Schnelles Tippen).',
      'Wähle in den Optionen die App Instant Sticker, falls verfügbar.',
    ], settings: true, availability: 'Nur auf Geräten mit Quick Launch und App-Auswahl.' },
  ],
};

const UNIVERSAL: Tip[] = [
  { id: 'quick-tile', title: 'Magnet per Kachel schalten', summary: 'Direkt aus den Android-Schnelleinstellungen.', steps: [
    'Ziehe die Schnelleinstellungen vollständig herunter und öffne die Bearbeitung.',
    'Füge die Kachel Sticker-Magnet hinzu.',
    'Tippe die Kachel an, um den Magnet zu starten oder zu stoppen.',
  ] },
  { id: 'widget', title: 'Magnet per Widget schalten', summary: 'Ein Schalter direkt auf deinem Startbildschirm.', steps: [
    'Halte eine freie Stelle auf dem Startbildschirm gedrückt.',
    'Öffne Widgets und suche nach Instant Sticker.',
    'Ziehe das Sticker-Magnet-Widget auf den Startbildschirm.',
  ] },
  { id: 'app-shortcut', title: 'Magnet über das App-Symbol schalten', summary: 'Per Kontextmenü, ohne die App zu öffnen.', steps: [
    'Halte das Symbol von Instant Sticker auf dem Startbildschirm gedrückt.',
    'Wähle Sticker-Magnet an/aus, sofern dein Launcher diese Kurzbefehle anzeigt.',
  ] },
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

function TipDetails({ tip }: { tip: Tip }) {
  const { colors } = useTheme();
  const [settingsFailed, setSettingsFailed] = useState(false);
  return (
    <View style={styles.details}>
      {tip.steps.map((step, index) => (
        <View key={step} style={styles.step}>
          <Text style={[styles.number, { color: colors.accentText }]}>{index + 1}.</Text>
          <Text style={[styles.body, { color: colors.textPrimary }]}>{step}</Text>
        </View>
      ))}
      {tip.availability && <Text style={[styles.note, { color: colors.textSecondary }]}>{tip.availability}</Text>}
      {tip.settings && (
        <EditorButton label="Android-Einstellungen öffnen" onPress={() => {
          setSettingsFailed(false);
          void Linking.sendIntent('android.settings.SETTINGS').catch(() => setSettingsFailed(true));
        }} />
      )}
      {settingsFailed && (
        <Text accessibilityLiveRegion="polite" style={[styles.note, { color: colors.textSecondary }]}>
          Bitte öffne die Android-Einstellungen manuell und folge den Schritten oben.
        </Text>
      )}
    </View>
  );
}

function TipSection({ name, tips, expanded, onToggle }: {
  name: string;
  tips: Tip[];
  expanded: string | null;
  onToggle: (id: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <SettingsSection label={name}>
      {tips.map((tip, index) => {
        const open = expanded === tip.id;
        const Chevron = open ? CaretDown : CaretRight;
        return (
          <View key={tip.id}>
            {index > 0 && <SettingsDivider />}
            <PressableScale
              onPress={() => onToggle(tip.id)}
              accessibilityRole="button"
              accessibilityLabel={`${tip.title}, ${tip.summary}`}
              accessibilityState={{ expanded: open }}
              style={styles.tip}
            >
              <View style={styles.labels}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>{tip.title}</Text>
                <Text style={[styles.note, { color: colors.textSecondary }]}>{tip.summary}</Text>
              </View>
              <Chevron size={16} color={colors.textSecondary} weight="bold" />
            </PressableScale>
            {open && <TipDetails tip={tip} />}
          </View>
        );
      })}
    </SettingsSection>
  );
}

export function ShortcutTips() {
  const name = useManufacturer();
  const { colors } = useTheme();
  const [tab, setTab] = useState<'mine' | 'all'>('mine');
  const [expanded, setExpanded] = useState<string | null>(null);
  const known = Boolean(TIPS[name]);
  const toggle = (id: string) => setExpanded((prev) => prev === id ? null : id);
  return (
    <>
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        {known ? `Kurzbefehle für ${name}. Wähle eine Anleitung aus.` : 'Die allgemeinen Kurzbefehle funktionieren ohne herstellerspezifische Gesten.'}
      </Text>
      <SegmentedTabs<'mine' | 'all'>
        shape="control"
        value={tab}
        onChange={(value) => { setTab(value); setExpanded(null); }}
        options={[{ value: 'mine', label: 'Für dein Gerät' }, { value: 'all', label: 'Alle Geräte' }]}
      />
      {tab === 'mine' && TIPS[name] && <TipSection name={name} tips={TIPS[name]} expanded={expanded} onToggle={toggle} />}
      <TipSection name="Für alle Handys" tips={UNIVERSAL} expanded={expanded} onToggle={toggle} />
      {tab === 'all' && Object.entries(TIPS).map(([brand, tips]) => (
        <TipSection key={brand} name={brand} tips={tips} expanded={expanded} onToggle={toggle} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: Space.sm, gap: Space.md },
  labels: { flex: 1, minWidth: 0, gap: Space.xxs },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  note: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.4 },
  details: { gap: Space.sm, paddingBottom: Space.md },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.sm },
  number: { fontFamily: Fonts.semibold, fontSize: FontSize.body, minWidth: 18 },
  body: { flex: 1, minWidth: 0, fontFamily: Fonts.regular, fontSize: FontSize.body, lineHeight: FontSize.body * 1.4 },
});
