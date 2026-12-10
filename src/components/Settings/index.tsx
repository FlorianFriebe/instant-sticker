/**
 * "Einstellungen": Sticker-Magnet first, then packs, sync, editor, design, help and "Über die App".
 * Each section is its own component in this folder; this screen only puts them together.
 */
import React, { useState } from 'react';
import { Modal, Platform, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CaretLeft } from '../../icons';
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
import { PacksSection } from './PacksSection';
import { SyncSection } from './SyncSection';
import type { DriveSync } from '../../app/useDriveSync';

/** The modal draws edge-to-edge behind the Android status bar; keep the header below it. */
const STATUS_BAR_INSET = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

interface SettingsModalProps {
  visible: boolean;
  settings: OverlaySettings;
  onClose: () => void;
  onChangeSettings: (next: OverlaySettings) => void;
  onAddQuickTile: () => void;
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
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  settings,
  onClose,
  onChangeSettings,
  onAddQuickTile,
  onPacksRestored,
  onReplayOnboarding,
  onShowWhatsNew,
  updateCheck,
  onCheckUpdate,
  driveSync,
}) => {
  const { colors } = useTheme();
  const myStyle = useSavedMyStyle(visible);
  const [styleOpen, setStyleOpen] = useState(false);
  /** Own colours picked in "Mein Stil" while the settings are open. */
  const [recentColors, setRecentColors] = useState<string[]>([]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.bg }]}>
          <View style={styles.header}>
            <GlassButton
              icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
              onPress={onClose}
              accessibilityLabel="Zurück"
              size={44}
            />
            <Text style={[styles.title, { color: colors.textPrimary }]}>Einstellungen</Text>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <CatchSection
              visible={visible}
              settings={settings}
              onChangeSettings={onChangeSettings}
              onAddQuickTile={onAddQuickTile}
            />
            <PacksSection visible={visible} onPacksRestored={onPacksRestored} />
            <SyncSection visible={visible} sync={driveSync} />
            <EditorSection hasStyle={myStyle.saved !== null} onOpenMyStyle={() => setStyleOpen(true)} />
            <DesignSection />
            <HelpSection visible={visible} onReplayOnboarding={onReplayOnboarding} />
            <AboutSection
              visible={visible}
              onShowWhatsNew={onShowWhatsNew}
              updateCheck={updateCheck}
              onCheckUpdate={onCheckUpdate}
            />
          </ScrollView>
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
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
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
  content: {
    ...contentColumn,
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
    gap: Space.lg,
  },
});
