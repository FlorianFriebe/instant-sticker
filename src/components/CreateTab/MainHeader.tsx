import React from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
import { FolderOpen, GearSix } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Radii, Space } from '../../theme';
import { GlassButton } from '../ui';
import { STICKER_FANG_HEIGHT, StickerFangToggle } from './StickerFangToggle';

interface MainHeaderProps {
  watcherRunning: boolean;
  onToggleWatcher: () => void;
  onOpenSystemPicker: () => void;
  onOpenSettings: () => void;
}

const GLASS_SIZE = 44;
const ICON_SIZE = 20;
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
/** Full height of the orange header, status bar included (see TabHeaderBackdrop). */
export const MAIN_HEADER_HEIGHT = STATUS_BAR + Space.lg * 2 + Math.max(GLASS_SIZE, STICKER_FANG_HEIGHT);

/** Orange header of the main view: files, the big Sticker-Fang toggle, settings. */
export const MainHeader: React.FC<MainHeaderProps> = ({
  watcherRunning,
  onToggleWatcher,
  onOpenSystemPicker,
  onOpenSettings,
}) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.header, { backgroundColor: colors.header }]}>
      <GlassButton
        onAccent
        size={GLASS_SIZE}
        accessibilityLabel="Datei auswählen"
        onPress={onOpenSystemPicker}
        icon={<FolderOpen size={ICON_SIZE} color={colors.headerText} weight="regular" />}
      />
      <StickerFangToggle running={watcherRunning} onToggle={onToggleWatcher} />
      <GlassButton
        onAccent
        size={GLASS_SIZE}
        accessibilityLabel="Einstellungen"
        onPress={onOpenSettings}
        icon={<GearSix size={ICON_SIZE} color={colors.headerText} weight="regular" />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    // Edge-to-edge: the header colour runs behind the status bar.
    paddingTop: STATUS_BAR + Space.lg,
    paddingBottom: Space.lg,
    borderBottomLeftRadius: Radii.sheet,
    borderBottomRightRadius: Radii.sheet,
  },
});
