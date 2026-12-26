/** "Sticker-Magnet" page under the big on/off card: open right away, the catch rules and the quick tile. */
import React from 'react';
import { CaretRight, Check, Lightning, SpeakerHigh, SquaresFour } from '../../icons';
import { useTheme } from '../../ThemeContext';
import type { OverlaySettings } from '../../types';
import { FangRulesRows } from '../FangRules';
import { useFangRules } from '../FangRules/useFangRules';
import { SettingsRow } from '../SettingsRow';
import { SettingsDivider, SettingsSection, SettingsSwitch } from './SettingsSection';

interface CatchSectionProps {
  visible: boolean;
  settings: OverlaySettings;
  onChangeSettings: (next: OverlaySettings) => void;
  onAddQuickTile: () => void;
  /** The tile already sits in the quick settings: the row only says so. */
  quickTileAdded: boolean;
}

export const CatchSection: React.FC<CatchSectionProps> = ({
  visible,
  settings,
  onChangeSettings,
  onAddQuickTile,
  quickTileAdded,
}) => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  const fang = useFangRules(visible);
  return (
    <SettingsSection label="Einstellungen">
      <SettingsRow
        icon={<Lightning size={18} color={iconColor} weight="bold" />}
        title="Sofort im Editor öffnen"
        subtitle="Wenn aus: dezente Mitteilung, die Aufnahme wartet auf der Startseite."
        right={
          <SettingsSwitch
            accessibilityLabel="Sofort im Editor öffnen"
            value={settings.autoOpenEnabled}
            onChange={(v) => onChangeSettings({ ...settings, autoOpenEnabled: v })}
          />
        }
      />
      <FangRulesRows visible={visible} state={fang} />
      <SettingsDivider />
      {quickTileAdded ? (
        <SettingsRow
          icon={<SquaresFour size={18} color={iconColor} weight="bold" />}
          title="In den Schnelleinstellungen"
          subtitle="Zieh die Leiste herunter und tippe auf die Kachel, um den Magnet ein- und auszuschalten."
          right={<Check size={18} color={colors.success} weight="bold" />}
        />
      ) : (
        <SettingsRow
          icon={<SquaresFour size={18} color={iconColor} weight="bold" />}
          title="Zu den Schnelleinstellungen hinzufügen"
          subtitle="Sticker-Magnet per Kachel ein- und ausschalten."
          right={<CaretRight size={16} color={colors.textSecondary} weight="bold" />}
          onPress={onAddQuickTile}
        />
      )}
      <SettingsDivider />
      <SettingsRow
        icon={<SpeakerHigh size={18} color={iconColor} weight="bold" />}
        title="Ton übernehmen"
        subtitle="Bildschirmaufnahmen mit Ton werden Sticker mit Ton (auch beim Express-Magnet)."
        right={
          <SettingsSwitch
            accessibilityLabel="Ton übernehmen"
            value={fang.rules.takeSound}
            onChange={(takeSound) => fang.update({ takeSound })}
          />
        }
      />
    </SettingsSection>
  );
};
