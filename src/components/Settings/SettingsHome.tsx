/**
 * Non-scrolling settings overview: quick tiles, grouped navigation cards and explicit pages in very short windows.
 */
import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type { DriveSync } from '../../app/useDriveSync';
import { CaretLeft, CaretRight, Crop, Info, Lightning, Package, Star, Sun } from '../../icons';
import { PressableScale, useHapticsSetting } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { ContentLayout, Fonts, FontSize, Radii, Space } from '../../theme';
import { useCornerStart } from '../EditorScreen/crop/cornerStart';
import { useAutoLoopSetting } from '../EditorScreen/trim/autoLoopSetting';
import { useFangRules } from '../FangRules/useFangRules';
import { SettingsRow } from '../SettingsRow';
import { StickerFangIcon } from '../ui';
import { Text } from '../ui/Text';
import { QuickTiles } from './QuickTiles';
import { formatBytes } from './settingsLogic';
import {
  appearanceWord,
  editorSummary,
  magnetSummary,
  settingsHomeLayout,
  type SettingsGroupId,
  type SettingsHomeUnit,
} from './settingsSummary';
import { useStorageUsage } from './useStorageUsage';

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

const GROUP_TITLES: Record<SettingsGroupId, string> = {
  create: 'Erstellen',
  app: 'Packs & App',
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

type HomeBlock =
  | { kind: 'quick'; unit: Extract<SettingsHomeUnit, { kind: 'quick' }> }
  | { kind: 'group'; group: SettingsGroupId; units: Extract<SettingsHomeUnit, { kind: 'group' }>[] };

function groupUnits(units: SettingsHomeUnit[]): HomeBlock[] {
  const blocks: HomeBlock[] = [];
  for (const unit of units) {
    if (unit.kind === 'quick') {
      blocks.push({ kind: 'quick', unit });
      continue;
    }
    const prev = blocks[blocks.length - 1];
    if (prev && prev.kind === 'group' && prev.group === unit.group) {
      prev.units.push(unit);
    } else {
      blocks.push({ kind: 'group', group: unit.group, units: [unit] });
    }
  }
  return blocks;
}

export function SettingsHome(p: SettingsHomeProps) {
  const { colors, mode } = useTheme();
  const window = useWindowDimensions();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [hapticsOn] = useHapticsSetting();
  const { usage } = useStorageUsage(p.visible);
  const { rules } = useFangRules(p.visible);
  const [autoLoop] = useAutoLoopSetting();
  const [corner] = useCornerStart();
  const packs = [
    p.sync.enabled ? 'Google Drive an' : 'Google Drive aus',
    p.sync.packCount === 1 ? '1 Pack' : `${p.sync.packCount} Packs`,
  ];
  if (usage) packs.push(`${formatBytes(usage.packsBytes + usage.cacheBytes)} belegt`);

  const layout = settingsHomeLayout(
    size?.width ?? Math.min(window.width, ContentLayout.maxWidth) - Space.lg * 2,
    // Interim budget only until the actual safe-area/header-adjusted viewport has measured.
    size?.height ?? Math.max(0, window.height - 112),
    window.fontScale,
  );
  const index = Math.min(pageIndex, layout.pages.length - 1);
  const blocks = groupUnits(layout.pages[index]!);
  const ic = colors.textPrimary;
  const chevron = <CaretRight size={16} color={colors.textSecondary} weight="bold" />;
  const nav = (page: SettingsPage, icon: React.ReactNode, subtitle: string, iconBg?: string) => ({
    icon,
    iconBg,
    title: PAGE_TITLES[page],
    subtitle,
    onPress: () => p.onOpen(page),
  });
  const rows = [
    nav(
      'magnet',
      <StickerFangIcon size={18} color={p.magnetOn ? colors.accent : ic} variant={p.magnetOn ? 'filled' : 'outline'} />,
      magnetSummary(p.magnetOn, rules),
      p.magnetOn ? colors.accentSurface : undefined,
    ),
    {
      icon: <Star size={18} color={p.hasStyle ? colors.accent : ic} weight={p.hasStyle ? 'fill' : 'bold'} />,
      iconBg: p.hasStyle ? colors.accentSurface : undefined,
      title: 'Mein Stil',
      subtitle: p.hasStyle ? 'Gespeichert' : 'Standard-Stil anlegen',
      onPress: p.onOpenMyStyle,
    },
    nav('editor', <Crop size={18} color={ic} weight="bold" />, editorSummary(corner, autoLoop)),
    nav('packs', <Package size={18} color={ic} weight="bold" />, packs.join(' · ')),
    nav('look', <Sun size={18} color={ic} weight="bold" />, `${appearanceWord(mode)} · Vibration ${hapticsOn ? 'an' : 'aus'}`),
    nav(
      'tips',
      <Lightning size={18} color={colors.accent} weight="fill" />,
      'Seitentaste, Kachel & Widgets',
      colors.accentSurface,
    ),
    nav('help', <Info size={18} color={ic} weight="bold" />, 'Einführung, Neuigkeiten, Version'),
  ];
  const sync = () => {
    if (p.sync.enabled) {
      void p.sync.disconnect();
      return;
    }
    p.onOpen('packs');
    void p.sync.connect();
  };

  return (
    <View
      testID="settings-home-viewport"
      style={styles.viewport}
      onLayout={({ nativeEvent: { layout: next } }) => {
        setSize((prev) =>
          prev && prev.width === next.width && prev.height === next.height
            ? prev
            : { width: next.width, height: next.height },
        );
      }}
    >
      {blocks.map((block) =>
        block.kind === 'quick' ? (
          <QuickTiles
            key={`quick-${block.unit.start}`}
            magnetOn={p.magnetOn}
            onToggleMagnet={p.onToggleMagnet}
            syncOn={p.sync.enabled}
            syncBusy={p.sync.busy}
            onSync={sync}
            start={block.unit.start}
            count={block.unit.count}
            height={block.unit.height}
          />
        ) : (
          <View key={`group-${block.group}-${block.units[0]!.start}`} style={styles.section}>
            {layout.showHeaders && (
              <View style={[styles.sectionHeader, { height: layout.headerHeight }]}>
                <Text numberOfLines={1} style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  {GROUP_TITLES[block.group]}
                </Text>
              </View>
            )}
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              {block.units.map((unit, rowIndex) => (
                <View key={unit.start} style={styles.categoryLine}>
                  {rowIndex > 0 && (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.separator,
                        layout.categoryColumns === 1 && styles.separatorInset,
                        { backgroundColor: colors.line },
                      ]}
                    />
                  )}
                  {rows.slice(unit.start, unit.start + unit.count).map((item, columnIndex) => (
                    <View
                      key={item.title}
                      style={[
                        styles.categoryCell,
                        columnIndex > 0 && { borderLeftColor: colors.line, borderLeftWidth: StyleSheet.hairlineWidth },
                      ]}
                    >
                      <SettingsRow
                        {...item}
                        right={chevron}
                        compactHeight={unit.height}
                        showSubtitle={layout.showSubtitles}
                      />
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </View>
        ),
      )}
      {layout.pages.length > 1 && (
        <View style={styles.pager}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Vorherige Einstellungsseite"
            accessibilityState={{ disabled: index === 0 }}
            disabled={index === 0}
            onPress={() => setPageIndex(index - 1)}
            style={styles.pageButton}
          >
            <CaretLeft size={20} color={index === 0 ? colors.textSecondary : ic} weight="bold" />
          </PressableScale>
          <Text accessibilityLiveRegion="polite" style={[styles.pageText, { color: colors.textSecondary }]}>
            {index + 1} / {layout.pages.length}
          </Text>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Nächste Einstellungsseite"
            accessibilityState={{ disabled: index === layout.pages.length - 1 }}
            disabled={index === layout.pages.length - 1}
            onPress={() => setPageIndex(index + 1)}
            style={styles.pageButton}
          >
            <CaretRight size={20} color={index === layout.pages.length - 1 ? colors.textSecondary : ic} weight="bold" />
          </PressableScale>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, gap: Space.sm },
  section: {},
  sectionHeader: {
    justifyContent: 'flex-end',
    paddingHorizontal: Space.xs,
    paddingBottom: Space.xs,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xs,
    letterSpacing: 0.3,
  },
  card: { borderRadius: Radii.card, overflow: 'hidden' },
  categoryLine: { flexDirection: 'row' },
  separator: { position: 'absolute', top: 0, left: 0, right: 0, height: StyleSheet.hairlineWidth, zIndex: 1 },
  separatorInset: { left: Space.md, right: Space.md },
  categoryCell: { flex: 1, minWidth: 0 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', minHeight: 48 },
  pageButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  pageText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
