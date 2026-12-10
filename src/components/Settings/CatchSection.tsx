/** "Sticker-Magnet" page under the big on/off card: open right away, the catch rules and the quick tile. */
import React from 'react';
import { CaretRight, Lightning, SquaresFour } from '../../icons';
import { useTheme } from '../../ThemeContext';
import type { OverlaySettings } from '../../types';
import { FangRulesRows } from '../FangRules';
import { SettingsRow } from '../SettingsRow';
import { SettingsDivider, SettingsSection, SettingsSwitch } from './SettingsSection';

interface CatchSectionProps {
  visible: boolean;
  settings: OverlaySettings;
  onChangeSettings: (next: OverlaySettings) => void;
  onAddQuickTile: () => void;
}

export const CatchSection: React.FC<CatchSectionProps> = ({ visible, settings, onChangeSettings, onAddQuickTile }) => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  return (
    <SettingsSection label="EINSTELLUNGEN">
      <SettingsRow
        icon={<Lightning size={18} color={iconColor} weight="bold" />}
        title="Sofort im Editor öffnen"
        subtitle="Wenn aus: dezente Mitteilung, die Aufnahme landet in deiner Inbox."
        right={
          <SettingsSwitch
            value={settings.autoOpenEnabled}
            onChange={(v) => onChangeSettings({ ...settings, autoOpenEnabled: v })}
          />
        }
      />
      <FangRulesRows visible={visible} />
      <SettingsDivider />
      <SettingsRow
        icon={<SquaresFour size={18} color={iconColor} weight="bold" />}
        title="In Schnellstartleiste legen"
        subtitle="Sticker-Magnet per Kachel ein- und ausschalten."
        right={<CaretRight size={16} color={colors.textSecondary} weight="bold" />}
        onPress={onAddQuickTile}
      />
    </SettingsSection>
  );
};
