/**
 * Start page of the settings (E1): four quick tiles, then three groups. Every row shows its
 * state in grey and opens a short page of its own.
 */
import React from 'react';
import { View } from 'react-native';
import type { DriveSync } from '../../app/useDriveSync';
import { CaretRight, Crop, Info, Package, Star, Sun } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import { useCornerStart } from '../EditorScreen/crop/cornerStart';
import { useAutoLoopSetting } from '../EditorScreen/trim/autoLoopSetting';
import { useFangRules } from '../FangRules/useFangRules';
import { SettingsRow } from '../SettingsRow';
import { StickerFangIcon } from '../ui';
import { ShortcutTipCard } from './ShortcutTips';
import { QuickTiles } from './QuickTiles';
import { useHapticsSetting } from '../../motion';
import { useStorageUsage } from './useStorageUsage';
import { formatBytes } from './settingsLogic';
import { SettingsDivider, SettingsSection } from './SettingsSection';
import { appearanceWord, editorSummary, magnetSummary } from './settingsSummary';

/** The pages behind the rows of the start page. */
export type SettingsPage = 'magnet' | 'editor' | 'packs' | 'tips' | 'look' | 'help';

export const PAGE_TITLES: Record<SettingsPage, string> = {
  magnet: 'Sticker-Magnet',
  editor: 'Editor',
  packs: 'Packs und Sicherung',
  tips: 'Schneller zum Sticker',
  look: 'Aussehen und Vibration',
  help: 'Hilfe und Info',
};

interface SettingsHomeProps {
  visible: boolean;
  magnetOn: boolean;
  onToggleMagnet: () => void;
  sync: DriveSync;
  hasStyle: boolean;
  onOpenMyStyle: () => void;
  onOpen: (page: SettingsPage) => void;
}

export function SettingsHome(p: SettingsHomeProps) {
  const { colors, mode } = useTheme();
  const [hapticsOn] = useHapticsSetting();
  const { usage } = useStorageUsage(p.visible);
  const { rules } = useFangRules(p.visible);
  const [autoLoop] = useAutoLoopSetting();
  const [corner] = useCornerStart();
  const packs = [p.sync.enabled ? "Google Drive an" : "Google Drive aus", p.sync.packCount === 1 ? "1 Pack" : `${p.sync.packCount} Packs`];
  if (usage) packs.push(`${formatBytes(usage.packsBytes + usage.cacheBytes)} belegt`);
  const ic = colors.textPrimary;
  const chevron = <CaretRight size={16} color={colors.textSecondary} weight="bold" />;
  const row = (page: SettingsPage, icon: React.ReactNode, subtitle: string) => (
    <SettingsRow icon={icon} title={PAGE_TITLES[page]} subtitle={subtitle} right={chevron} onPress={() => p.onOpen(page)} />
  );

  return (
    <View style={{ gap: Space.lg }}>
      <QuickTiles
        magnetOn={p.magnetOn}
        onToggleMagnet={p.onToggleMagnet}
        syncOn={p.sync.enabled}
        onSync={() => {
          if (p.sync.enabled) {
            void p.sync.disconnect();
            return;
          }
          // Switching on needs Google's sign-in: show it on the Drive page.
          p.onOpen('packs');
          void p.sync.connect();
        }}
      />
      <ShortcutTipCard onOpen={() => p.onOpen("tips")} />
      <SettingsSection label="STICKER ERSTELLEN">
        {row('magnet', <StickerFangIcon size={18} color={ic} variant="outline" />, magnetSummary(p.magnetOn, rules))}
        <SettingsDivider />
        <SettingsRow
          icon={<Star size={18} color={ic} weight="bold" />}
          title="Mein Stil"
          subtitle={p.hasStyle ? 'Gespeichert, im Editor über den Stern' : 'Noch kein Stil gespeichert'}
          right={chevron}
          onPress={p.onOpenMyStyle}
        />
        <SettingsDivider />
        {row('editor', <Crop size={18} color={ic} weight="bold" />, editorSummary(corner, autoLoop))}
      </SettingsSection>
      <SettingsSection label="PACKS UND SICHERUNG">
        {row('packs', <Package size={18} color={ic} weight="bold" />, packs.join(" · "))}
      </SettingsSection>
      <SettingsSection label="APP">
        {row('look', <Sun size={18} color={ic} weight="bold" />, `${appearanceWord(mode)} · Vibration ${hapticsOn ? "an" : "aus"}`)}
        <SettingsDivider />
        {row('help', <Info size={18} color={ic} weight="bold" />, 'Anleitung, Neuigkeiten, Version')}
      </SettingsSection>
    </View>
  );
}
