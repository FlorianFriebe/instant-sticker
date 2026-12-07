/** Settings section "EDITOR": start/end detection for screen recordings and "Mein Stil". */
import React from 'react';
import { ArrowsClockwise, CaretRight, Star } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { useAutoLoopSetting } from '../EditorScreen/trim/autoLoopSetting';
import { SettingsRow } from '../SettingsRow';
import { SettingsDivider, SettingsSection, SettingsSwitch } from './SettingsSection';

interface EditorSectionProps {
  /** A style is saved ("Mein Stil"). */
  hasStyle: boolean;
  onOpenMyStyle: () => void;
}

export const EditorSection: React.FC<EditorSectionProps> = ({ hasStyle, onOpenMyStyle }) => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  const [autoLoopOn, setAutoLoopOn] = useAutoLoopSetting();
  return (
    <SettingsSection label="EDITOR">
      <SettingsRow
        icon={<Star size={18} color={iconColor} weight="bold" />}
        title="Mein Stil"
        subtitle={
          hasStyle
            ? 'Dein gespeicherter Look für neue Sticker. Im Editor über den Stern anwenden.'
            : 'Noch kein Stil gespeichert. Hier festlegen, im Editor über den Stern anwenden.'
        }
        right={<CaretRight size={16} color={colors.textSecondary} weight="bold" />}
        onPress={onOpenMyStyle}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<ArrowsClockwise size={18} color={iconColor} weight="bold" />}
        title="Start und Ende erkennen"
        subtitle="Setzt bei Bildschirmaufnahmen eines GIFs Start und Ende auf genau eine Schleife."
        right={<SettingsSwitch value={autoLoopOn} onChange={setAutoLoopOn} />}
      />
    </SettingsSection>
  );
};
