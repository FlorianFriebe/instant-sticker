/**
 * Four big tiles at the top of the settings, like Android's quick settings: Sticker-Magnet,
 * Aussehen (System → Hell → Dunkel), Vibration and Google-Drive-Sync. On = orange.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleHalf, CloudCheck, Moon, Sun, Vibrate } from '../../icons';
import { PressableScale, toggleHaptic, useHapticsSetting } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { StickerFangIcon } from '../ui';
import { Text } from '../ui/Text';
import { appearanceWord, nextAppearance } from './settingsSummary';

const ICON = 20;
const TILE_HEIGHT = 60;

interface QuickTilesProps {
  magnetOn: boolean;
  onToggleMagnet: () => void;
  syncOn: boolean;
  /** Off: opens the Drive page (connecting needs Google's dialog); on: switches off. */
  onSync: () => void;
}

interface TileProps {
  label: string;
  on: boolean;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  /** A tile with three states (Aussehen) is never orange. */
  role?: 'switch' | 'button';
}

function Tile({ label, on, icon, onPress, role = 'switch' }: TileProps) {
  const { colors } = useTheme();
  const fg = on ? Brand.white : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'switch' ? { checked: on } : undefined}
      style={[styles.tile, { backgroundColor: on ? colors.accent : colors.card }]}
    >
      {icon(fg)}
      <Text numberOfLines={1} style={[styles.label, { color: fg }]}>
        {label}
      </Text>
    </PressableScale>
  );
}

export function QuickTiles({ magnetOn, onToggleMagnet, syncOn, onSync }: QuickTilesProps) {
  const { mode, setMode } = useTheme();
  const [hapticsOn, setHapticsOn] = useHapticsSetting();
  const ModeIcon = mode === 'dark' ? Moon : mode === 'light' ? Sun : CircleHalf;
  return (
    <View style={styles.row}>
      <Tile
        label={magnetOn ? 'Magnet an' : 'Magnet aus'}
        on={magnetOn}
        icon={(c) => <StickerFangIcon size={ICON} color={c} variant={magnetOn ? 'filled' : 'outline'} />}
        onPress={() => {
          toggleHaptic(!magnetOn);
          onToggleMagnet();
        }}
      />
      <Tile
        label={appearanceWord(mode)}
        on={false}
        role="button"
        icon={(c) => <ModeIcon size={ICON} color={c} weight="bold" />}
        onPress={() => setMode(nextAppearance(mode))}
      />
      <Tile
        label="Vibration"
        on={hapticsOn}
        icon={(c) => <Vibrate size={ICON} color={c} weight="bold" />}
        // The vibration switch plays its own feedback (only when it turns on).
        onPress={() => setHapticsOn(!hapticsOn)}
      />
      <Tile
        label={syncOn ? 'Sync an' : 'Sync aus'}
        on={syncOn}
        icon={(c) => <CloudCheck size={ICON} color={c} weight="bold" />}
        onPress={onSync}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.sm },
  tile: {
    flex: 1,
    minWidth: 0,
    height: TILE_HEIGHT,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xxs,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
