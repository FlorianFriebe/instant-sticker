/** Settings section "HILFE": replay the intro, the guide in the wiki, the crash report and privacy. */
import React from 'react';
import { Linking } from 'react-native';
import { ArrowSquareOut, BookOpen, Bug, CaretRight, HandWaving, ShieldCheck } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { SettingsRow } from '../SettingsRow';
import { useCrashLogStatus } from '../useCrashLogStatus';
import { SettingsDivider, SettingsSection } from './SettingsSection';

const WIKI_URL = 'https://github.com/FlorianFriebe/instant-sticker/wiki';
const PRIVACY_URL = `${WIKI_URL}/Datenschutz`;

const open = (url: string) => void Linking.openURL(url).catch(() => {});

interface HelpSectionProps {
  visible: boolean;
  onReplayOnboarding: () => void;
}

export const HelpSection: React.FC<HelpSectionProps> = ({ visible, onReplayOnboarding }) => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  const crashLog = useCrashLogStatus(visible);
  const external = <ArrowSquareOut size={16} color={colors.textSecondary} weight="bold" />;
  const chevron = <CaretRight size={16} color={colors.textSecondary} weight="bold" />;
  const crashSubtitle =
    crashLog.status.count === 0
      ? 'Kein Absturz gespeichert.'
      : `${crashLog.status.count === 1 ? '1 Bericht' : `${crashLog.status.count} Berichte`} auf deinem Handy. Wird nur gesendet, wenn du ihn teilst.`;

  return (
    <SettingsSection label="HILFE">
      <SettingsRow
        icon={<HandWaving size={18} color={iconColor} weight="bold" />}
        title="Einführung ansehen"
        subtitle="Die Begrüßung mit Sticker-Magnet und Galerie noch einmal."
        right={chevron}
        onPress={onReplayOnboarding}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<BookOpen size={18} color={iconColor} weight="bold" />}
        title="Anleitung"
        subtitle="Alle Funktionen erklärt, im Wiki."
        right={external}
        onPress={() => open(WIKI_URL)}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<Bug size={18} color={iconColor} weight="bold" />}
        title="Fehlerbericht senden"
        subtitle={crashSubtitle}
        right={chevron}
        onPress={crashLog.status.count > 0 ? () => void crashLog.share() : undefined}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<ShieldCheck size={18} color={iconColor} weight="bold" />}
        title="Datenschutz"
        subtitle="Kein Konto, kein Tracking. Deine Bilder bleiben auf dem Handy."
        right={external}
        onPress={() => open(PRIVACY_URL)}
      />
    </SettingsSection>
  );
};
