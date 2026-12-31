/**
 * "Einstellungen" (E1): non-scrolling adaptive overview and separately scrollable detail pages.
 */
import React, { useState } from 'react';
import { Platform, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CaretLeft } from '../../icons';
import { TabContent } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import type { ManualCheck } from '../../app/useUpdateCheck';
import type { OverlaySettings } from '../../types';
import { DEFAULT_MY_STYLE } from '../EditorScreen/myStyle/myStyle';
import { MyStylePage } from '../MyStyle/MyStylePage';
import { useSavedMyStyle } from '../MyStyle/useSavedMyStyle';
import { contentColumn, GlassButton } from '../ui';
import { AboutSection } from './AboutSection';
import { CatchSection } from './CatchSection';
import { DesignSection } from './DesignSection';
import { EditorSection } from './EditorSection';
import { HelpSection } from './HelpSection';
import { ShortcutTips } from './ShortcutTips';
import { WidgetsSection } from './WidgetsSection';
import { PacksSection } from './PacksSection';
import { DrivePage } from './DrivePage';
import { MagnetCard } from './MagnetCard';
import { PAGE_TITLES, SettingsHome, type SettingsPage } from './SettingsHome';
import type { DriveSync } from '../../app/useDriveSync';
import { PageModal } from '../ui/PageModal';

/** The modal draws edge-to-edge behind the Android status bar; keep the header below it. */
const STATUS_BAR_INSET = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

interface SettingsModalProps {
  visible: boolean;
  settings: OverlaySettings;
  onClose: () => void;
  onChangeSettings: (next: OverlaySettings) => void;
  onAddQuickTile: () => void;
  /** The Sticker-Magnet tile already sits in the quick settings. */
  quickTileAdded?: boolean;
  /** Packs were restored from a backup: reload the pack list. */
  onPacksRestored: () => void;
  /** "Einführung ansehen": close the settings and show the intro. */
  onReplayOnboarding: () => void;
  /** "Neuigkeiten": the latest news note again. */
  onShowWhatsNew: () => void;
  /** Result of the last "Nach Update suchen"; null before. */
  updateCheck: ManualCheck | null;
  onCheckUpdate: () => void;
  /** Google-Drive-Sync state and actions. */
  driveSync: DriveSync;
  /** Sticker-Magnet is listening, and switching it. */
  magnetOn: boolean;
  onToggleMagnet: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  settings,
  onClose,
  onChangeSettings,
  onAddQuickTile,
  quickTileAdded = false,
  onPacksRestored,
  onReplayOnboarding,
  onShowWhatsNew,
  updateCheck,
  onCheckUpdate,
  driveSync,
  magnetOn,
  onToggleMagnet,
}) => {
  const { colors } = useTheme();
  const myStyle = useSavedMyStyle(visible);
  const [styleOpen, setStyleOpen] = useState(false);
  /** Own colours picked in "Mein Stil" while the settings are open. */
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const [page, setPage] = useState<SettingsPage | null>(null);
  // Back: from a page to the start page, from there out of the settings.
  const back = () => (page ? setPage(null) : onClose());
  // Closed: next time the settings open on the start page.
  const [shown, setShown] = useState(visible);
  if (shown !== visible) {
    setShown(visible);
    if (!visible) setPage(null);
  }

  const body = (p: SettingsPage | null): React.ReactNode => {
    switch (p) {
      case null:
        return (
          <SettingsHome
            visible={visible}
            magnetOn={magnetOn}
            onToggleMagnet={onToggleMagnet}
            sync={driveSync}
            hasStyle={myStyle.saved !== null}
            onOpenMyStyle={() => setStyleOpen(true)}
            onOpen={setPage}
          />
        );
      case 'magnet':
        return (
          <>
            <MagnetCard on={magnetOn} onToggle={onToggleMagnet} />
            <CatchSection
              visible={visible}
              settings={settings}
              onChangeSettings={onChangeSettings}
              onAddQuickTile={onAddQuickTile}
              quickTileAdded={quickTileAdded}
            />
          </>
        );
      case 'editor':
        return <EditorSection />;
      case 'packs':
        return (
          <>
            <DrivePage visible={visible} sync={driveSync} />
            <PacksSection visible={visible} onPacksRestored={onPacksRestored} />
          </>
        );
      case 'tips':
        return <ShortcutTips />;
      case 'look':
        return (
          <>
            <DesignSection />
            <WidgetsSection />
          </>
        );
      case 'help':
        return (
          <>
            <AboutSection
              visible={visible}
              onShowWhatsNew={onShowWhatsNew}
              updateCheck={updateCheck}
              onCheckUpdate={onCheckUpdate}
            />
            <HelpSection visible={visible} onReplayOnboarding={onReplayOnboarding} />
          </>
        );
    }
  };

  return (
    <PageModal visible={visible} onRequestClose={back}>
      <SafeAreaProvider>
        <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.root, { backgroundColor: colors.bg }]}>
          <View style={styles.header}>
            <GlassButton
              icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
              onPress={back}
              accessibilityLabel={page ? 'Zurück zu den Einstellungen' : 'Zurück'}
              size={44}
            />
            <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
              {page ? PAGE_TITLES[page] : 'Einstellungen'}
            </Text>
          </View>

          <TabContent tabKey={page ?? 'home'} direction={page ? 1 : -1} style={styles.fill}>
            {page === null ? (
              <View style={styles.home}>{body(page)}</View>
            ) : (
              <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                {body(page)}
              </ScrollView>
            )}
          </TabContent>
        </SafeAreaView>
      </SafeAreaProvider>

      <MyStylePage
        visible={visible && styleOpen}
        initial={myStyle.saved ?? DEFAULT_MY_STYLE}
        recentColors={recentColors}
        onRememberColor={(hex) => setRecentColors((prev) => [hex, ...prev.filter((c) => c !== hex)].slice(0, 3))}
        onSave={(style) => {
          myStyle.save(style);
          setStyleOpen(false);
        }}
        onDelete={
          myStyle.saved
            ? () => {
                myStyle.remove();
                setStyleOpen(false);
              }
            : undefined
        }
        onClose={() => setStyleOpen(false)}
      />
    </PageModal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fill: { flex: 1 },
  header: {
    ...contentColumn,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.md,
  },
  title: {
    flex: 1,
    marginLeft: Space.xs,
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.5,
  },
  home: {
    ...contentColumn,
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingBottom: Space.sm,
  },
  content: {
    ...contentColumn,
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
    gap: Space.lg,
  },
});
