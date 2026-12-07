/** Settings section "ÜBER DIE APP": installed version, the news again and "Nach Update suchen". */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { ArrowCircleUp, CaretRight, Info, Sparkle } from '../../icons';
import { WaStickerBridge } from '../../native/waSticker';
import { useTheme } from '../../ThemeContext';
import type { ManualCheck } from '../../app/useUpdateCheck';
import type { AppVersion } from '../../types';
import { SettingsRow } from '../SettingsRow';
import { SettingsDivider, SettingsSection } from './SettingsSection';

const CHECK_TEXT: Record<ManualCheck, string> = {
  checking: 'Suche …',
  current: 'Du hast die neueste Version.',
  found: 'Neue Version gefunden.',
  store: 'Updates kommen über den Play Store.',
  offline: 'Keine Verbindung. Später noch einmal versuchen.',
};

interface AboutSectionProps {
  visible: boolean;
  onShowWhatsNew: () => void;
  /** Result of the last "Nach Update suchen"; null before. */
  updateCheck: ManualCheck | null;
  onCheckUpdate: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ visible, onShowWhatsNew, updateCheck, onCheckUpdate }) => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  const [version, setVersion] = useState<AppVersion | null>(null);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    WaStickerBridge.getAppVersion()
      .then((v) => active && setVersion(v))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [visible]);

  const chevron = <CaretRight size={16} color={colors.textSecondary} weight="bold" />;
  const checking = updateCheck === 'checking';

  return (
    <SettingsSection label="ÜBER DIE APP">
      <SettingsRow
        icon={<Info size={18} color={iconColor} weight="bold" />}
        title="Version"
        subtitle={version ? `Instant Sticker ${version.name}` : 'Instant Sticker'}
        right={null}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<Sparkle size={18} color={iconColor} weight="bold" />}
        title="Neuigkeiten"
        subtitle="Was zuletzt dazugekommen ist."
        right={chevron}
        onPress={onShowWhatsNew}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<ArrowCircleUp size={18} color={iconColor} weight="bold" />}
        title="Nach Update suchen"
        subtitle={updateCheck ? CHECK_TEXT[updateCheck] : 'Schaut auf GitHub nach einer neuen Version.'}
        right={checking ? <ActivityIndicator size="small" color={colors.accent} /> : chevron}
        onPress={checking ? undefined : onCheckUpdate}
      />
    </SettingsSection>
  );
};
