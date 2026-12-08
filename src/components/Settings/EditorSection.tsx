/** Settings section "EDITOR": "Mein Stil", the rounding new stickers start with, start/end detection and the tablet control side. */
import React from 'react';
import { ArrowsClockwise, ArrowsLeftRight, CaretRight, Star } from '../../icons';
import { CornerIcon } from '../EditorScreen/ToolIcons';
import { useCornerStart } from '../EditorScreen/crop/cornerStart';
import { CornerStartRow } from './CornerStartRow';
import { useHandSide } from '../../app/handSide';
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
  const [side, setSide] = useHandSide();
  const [cornerStart, setCornerStart] = useCornerStart();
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
      <CornerStartRow
        icon={<CornerIcon size={18} color={iconColor} />}
        value={cornerStart}
        onChange={setCornerStart}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<ArrowsClockwise size={18} color={iconColor} weight="bold" />}
        title="Start und Ende erkennen"
        subtitle="Setzt bei Bildschirmaufnahmen eines GIFs Start und Ende auf genau eine Schleife."
        right={<SettingsSwitch value={autoLoopOn} onChange={setAutoLoopOn} />}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<ArrowsLeftRight size={18} color={iconColor} weight="bold" />}
        title="Bedienung links (Tablet)"
        subtitle="Werkzeuge und Pack-Liste stehen links. Geht auch, indem du den Griff auf die andere Seite ziehst."
        right={<SettingsSwitch value={side === 'left'} onChange={(on) => setSide(on ? 'left' : 'right')} />}
      />
    </SettingsSection>
  );
};
