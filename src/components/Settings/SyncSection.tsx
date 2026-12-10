/** Settings section "SYNC": Google-Drive-Sync on/off, account, last sync and "Jetzt abgleichen". */
import React, { useEffect, useState } from 'react';
import { ArrowsClockwise, CloudCheck } from '../../icons';
import { useTheme } from '../../ThemeContext';
import type { DriveSync } from '../../app/useDriveSync';
import { syncSubtitle } from '../../app/driveSyncLogic';
import { SettingsRow } from '../SettingsRow';
import { SettingsDivider, SettingsSection, SettingsSwitch } from './SettingsSection';

interface SyncSectionProps {
  visible: boolean;
  sync: DriveSync;
}

/** The time for "zuletzt vor x Min.", fresh every half minute while the settings are open. */
export function useNow(visible: boolean, lastSync: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!visible) return;
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [visible, lastSync]);
  return now;
}

export const SyncSection: React.FC<SyncSectionProps> = ({ visible, sync }) => {
  const { colors } = useTheme();
  const iconColor = colors.textPrimary;
  const now = useNow(visible, sync.lastSync);

  return (
    <SettingsSection label="SYNC">
      <SettingsRow
        icon={<CloudCheck size={18} color={iconColor} weight="bold" />}
        title="Mit Google Drive abgleichen"
        subtitle={syncSubtitle(sync, now)}
        right={
          <SettingsSwitch
            value={sync.enabled}
            onChange={(on) => void (on ? sync.connect() : sync.disconnect())}
          />
        }
      />
      {sync.enabled && (
        <>
          <SettingsDivider />
          <SettingsRow
            icon={<ArrowsClockwise size={18} color={iconColor} weight="bold" />}
            title="Jetzt abgleichen"
            subtitle={sync.error === 'Bitte neu verbinden.' ? 'Tippen verbindet Google Drive neu.' : 'Läuft sonst von selbst, wenn sich ein Pack ändert.'}
            right={null}
            onPress={sync.busy ? undefined : () => void (sync.error === 'Bitte neu verbinden.' ? sync.connect() : sync.syncNow())}
          />
        </>
      )}
    </SettingsSection>
  );
};
