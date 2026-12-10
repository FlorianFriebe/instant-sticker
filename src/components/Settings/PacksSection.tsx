/** Settings pages "Sichern und Wiederherstellen" (creator name, backup, restore) and "Speicherplatz" (used, empty the cache). */
import React from 'react';
import { Broom, CaretRight, CloudArrowDown, CloudArrowUp, HardDrives } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { SettingsRow } from '../SettingsRow';
import { usePackBackup } from '../usePackBackup';
import { PublisherNameRow } from './PublisherNameRow';
import { formatBytes } from './settingsLogic';
import { SettingsDivider, SettingsSection } from './SettingsSection';
import { usePublisherName } from './usePublisherName';
import { useStorageUsage } from './useStorageUsage';

interface PacksSectionProps {
  visible: boolean;
  /** Packs were restored from a backup: reload the pack list. */
  onPacksRestored: () => void;
  /** Which page: "Sichern und Wiederherstellen" or "Speicherplatz". */
  part: 'backup' | 'storage';
}

export const PacksSection: React.FC<PacksSectionProps> = ({ visible, onPacksRestored, part }) => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  const backup = usePackBackup(onPacksRestored);
  const publisher = usePublisherName(visible);
  const storage = useStorageUsage(visible);
  const chevron = <CaretRight size={16} color={colors.textSecondary} weight="bold" />;

  const storageSubtitle = storage.clearing
    ? 'Wird geleert …'
    : storage.usage
      ? `Packs ${formatBytes(storage.usage.packsBytes)} · Zwischenspeicher ${formatBytes(storage.usage.cacheBytes)}.` +
        (storage.freed !== null ? ` ${formatBytes(storage.freed)} frei gemacht.` : ' Tippen leert den Zwischenspeicher, deine Packs bleiben.')
      : 'Wird gemessen …';

  if (part === 'storage') {
    return (
      <SettingsSection label="SPEICHER">
        <SettingsRow
          icon={<HardDrives size={18} color={iconColor} weight="bold" />}
          title="Speicherplatz"
          subtitle={storageSubtitle}
          right={<Broom size={16} color={colors.textSecondary} weight="bold" />}
          onPress={storage.clearing || !storage.usage ? undefined : () => void storage.clear()}
        />
      </SettingsSection>
    );
  }

  return (
    <SettingsSection label="PACKS">
      <PublisherNameRow key={publisher.name ?? ''} name={publisher.name} onSave={publisher.save} />
      <SettingsDivider />
      <SettingsRow
        icon={<CloudArrowUp size={18} color={iconColor} weight="bold" />}
        title="Alle Packs sichern"
        subtitle={backup.busy === 'export' ? 'Wird gesichert …' : 'Läuft automatisch im Google-Backup des Handys. Hier zusätzlich als eine Datei.'}
        right={chevron}
        onPress={backup.busy ? undefined : () => void backup.exportAll()}
      />
      <SettingsDivider />
      <SettingsRow
        icon={<CloudArrowDown size={18} color={iconColor} weight="bold" />}
        title="Packs wiederherstellen"
        subtitle={backup.busy === 'import' ? 'Wird wiederhergestellt …' : 'Sicherung oder Pack-Datei wählen. Kommt als neue Packs dazu.'}
        right={chevron}
        onPress={backup.busy ? undefined : () => void backup.restore()}
      />
    </SettingsSection>
  );
};
