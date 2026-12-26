/** Settings page "Editor": the rounding new stickers start with, start/end detection and the tablet control side. */
import React from 'react';
import { ArrowsClockwise, ArrowsLeftRight } from '../../icons';
import { CornerIcon } from '../EditorScreen/ToolIcons';
import { useCornerStart } from '../EditorScreen/crop/cornerStart';
import { CornerStartRow } from './CornerStartRow';
import { ExportQualityRow } from './ExportQualityRow';
import { useHandSide } from '../../app/handSide';
import { useTheme } from '../../ThemeContext';
import { useAutoLoopSetting } from '../EditorScreen/trim/autoLoopSetting';
import { SettingsRow } from '../SettingsRow';
import { SettingsDivider, SettingsSection, SettingsSwitch } from './SettingsSection';

export const EditorSection: React.FC = () => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  const [autoLoopOn, setAutoLoopOn] = useAutoLoopSetting();
  const [side, setSide] = useHandSide();
  const [cornerStart, setCornerStart] = useCornerStart();
  return (
    <SettingsSection label="Editor">
      <CornerStartRow
        icon={<CornerIcon size={18} color={iconColor} />}
        value={cornerStart}
        onChange={setCornerStart}
      />
      <SettingsDivider />
      <ExportQualityRow />
      <SettingsDivider />
      <SettingsRow
        icon={<ArrowsClockwise size={18} color={iconColor} weight="bold" />}
        title="Start und Ende erkennen"
        subtitle="Setzt bei GIFs und ihren Bildschirmaufnahmen Start und Ende auf genau eine Schleife."
        right={<SettingsSwitch accessibilityLabel="Start und Ende erkennen" value={autoLoopOn} onChange={setAutoLoopOn} />}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<ArrowsLeftRight size={18} color={iconColor} weight="bold" />}
        title="Bedienung links (Tablet)"
        subtitle="Werkzeuge und Pack-Liste stehen links. Geht auch, indem du den Griff auf die andere Seite ziehst."
        right={
          <SettingsSwitch
            accessibilityLabel="Bedienung links (Tablet)"
            value={side === 'left'}
            onChange={(on) => setSide(on ? 'left' : 'right')}
          />
        }
      />
    </SettingsSection>
  );
};
