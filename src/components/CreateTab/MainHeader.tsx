import React from 'react';
import { Platform, StatusBar, StyleSheet, View } from 'react-native';
import { GearSix } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { HeaderLayout, Space } from '../../theme';
import { GlassButton, HeaderPlusIcon } from '../ui';
import { StickerFangToggle } from './StickerFangToggle';

interface MainHeaderProps {
  watcherRunning: boolean;
  /** Not drawn right now: the particle stream rests. */
  unseen?: boolean;
  onToggleWatcher: () => void;
  /** "+": the sheet with everything new: a sticker (all ways to start one) or a pack. */
  onNewSticker: () => void;
  onOpenSettings: () => void;
}

const GLASS_SIZE = 44;
const ICON_SIZE = 22;
const STATUS_BAR = Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
/** Full height of the header, status bar included; HeaderShield draws its orange surface. */
export const MAIN_HEADER_HEIGHT = STATUS_BAR + Space.lg * 2 + HeaderLayout.row;

/**
 * Header of the main view: new sticker (+), the big Sticker-Magnet toggle, settings. Its
 * orange surface (HeaderShield) stays in place while only these buttons slide with the page.
 */
export const MainHeader: React.FC<MainHeaderProps> = ({
  watcherRunning,
  unseen = false,
  onToggleWatcher,
  onNewSticker,
  onOpenSettings,
}) => {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      <GlassButton
        onAccent
        size={GLASS_SIZE}
        accessibilityLabel="Neu erstellen"
        onPress={onNewSticker}
        icon={<HeaderPlusIcon size={ICON_SIZE} color={colors.headerIcon} />}
      />
      {/* Wide screens: the pill stays phone-sized in the middle, the buttons go to the edges. */}
      <View style={styles.middle}>
        <StickerFangToggle running={watcherRunning} unseen={unseen} onToggle={onToggleWatcher} />
      </View>
      <GlassButton
        onAccent
        size={GLASS_SIZE}
        accessibilityLabel="Einstellungen"
        onPress={onOpenSettings}
        icon={<GearSix size={ICON_SIZE} color={colors.headerIcon} weight="fill" />}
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
    minHeight: MAIN_HEADER_HEIGHT,
    // Above the list and the orange surface (HeaderShield).
    zIndex: 2,
    // Wide screens too: the buttons sit at the left and right edge of the screen.
  },
  middle: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
});
