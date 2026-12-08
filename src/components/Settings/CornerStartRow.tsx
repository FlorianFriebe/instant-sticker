/** Settings row "Neue Sticker starten mit": the rounding a new sticker opens with (Eckig, TikTok, Eigene). */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Space } from '../../theme';
import type { CornerChoice } from '../EditorScreen/crop/cornerPresets';
import { SettingsRow } from '../SettingsRow';
import { EditorButton } from '../ui';

const OPTIONS: { value: CornerChoice; label: string }[] = [
  { value: 'square', label: 'Eckig' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'own', label: 'Eigene' },
];

interface CornerStartRowProps {
  icon: React.ReactNode;
  value: CornerChoice;
  onChange: (value: CornerChoice) => void;
}

export const CornerStartRow: React.FC<CornerStartRowProps> = ({ icon, value, onChange }) => (
  <View style={styles.wrap}>
    <SettingsRow
      icon={icon}
      title="Neue Sticker starten mit"
      subtitle="Rundung beim Öffnen des Editors. „Eigene“ ist dein zuletzt eingestellter Wert."
      right={null}
    />
    <View style={styles.buttons} accessibilityRole="radiogroup">
      {OPTIONS.map((o) => (
        <EditorButton key={o.value} label={o.label} selected={value === o.value} onPress={() => onChange(o.value)} />
      ))}
    </View>
  </View>
);

const styles = StyleSheet.create({
  wrap: { paddingBottom: Space.md },
  buttons: { flexDirection: 'row', gap: Space.xs },
});
