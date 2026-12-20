/**
 * Four quick tiles at the top of the settings, like Android's quick settings: Sticker-Magnet,
 * Aussehen (System → Hell → Dunkel), Vibration and Google-Drive-Sync. On = orange.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleHalf, Moon, Sun } from '../../icons';
import { PressableScale, toggleHaptic, useHapticsSetting } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { SettingsToggleTrack } from './SettingsSection';
import { Text } from '../ui/Text';
import { appearanceWord, nextAppearance } from './settingsSummary';

const ICON = 20;

interface QuickTilesProps {
  magnetOn: boolean;
  onToggleMagnet: () => void;
  syncOn: boolean;
  /** Off: opens the Drive page (connecting needs Google's dialog); on: switches off. */
  onSync: () => void;
  start: number;
  count: number;
  height: number;
}

interface TileProps {
  label: string;
  on: boolean;
  icon?: (color: string) => React.ReactNode;
  displayLabel?: string;
  onPress: () => void;
  /** A tile with three states (Aussehen) is never orange. */
  role?: 'switch' | 'button';
  height: number;
}

function Tile({ label, displayLabel = label, on, icon, onPress, height, role = 'switch' }: TileProps) {
  const { colors } = useTheme();
  const fg = colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'switch' ? { checked: on } : undefined}
      style={[styles.tile, { height, backgroundColor: colors.card }]}
    >
      {role === 'switch' ? <SettingsToggleTrack value={on} /> : icon?.(fg)}
      <Text style={[styles.label, { color: fg }]}>
        {displayLabel}
      </Text>
    </PressableScale>
  );
}

export function QuickTiles({ magnetOn, onToggleMagnet, syncOn, onSync, start, count, height }: QuickTilesProps) {
  const { mode, setMode } = useTheme();
  const [hapticsOn, setHapticsOn] = useHapticsSetting();
  const ModeIcon = mode === 'dark' ? Moon : mode === 'light' ? Sun : CircleHalf;
  const tiles = [
      <Tile key="magnet" height={height}
        label={magnetOn ? 'Magnet an' : 'Magnet aus'}
        on={magnetOn}
        displayLabel="Magnet"
        onPress={() => {
          toggleHaptic(!magnetOn);
          onToggleMagnet();
        }}
      />,
      <Tile key="appearance" height={height}
        label={appearanceWord(mode)}
        on={false}
        role="button"
        icon={(c) => <ModeIcon size={ICON} color={c} weight="bold" />}
        onPress={() => setMode(nextAppearance(mode))}
      />,
      <Tile key="vibration" height={height}
        label={hapticsOn ? 'Vibration an' : 'Vibration aus'}
        on={hapticsOn}
        displayLabel="Vibration"
        // The vibration switch plays its own feedback (only when it turns on).
        onPress={() => setHapticsOn(!hapticsOn)}
      />,
      <Tile key="sync" height={height}
        label={syncOn ? 'Sync an' : 'Sync aus'}
        on={syncOn}
        displayLabel="Sync"
        onPress={onSync}
      />,
  ];
  return <View style={styles.row}>{tiles.slice(start, start + count)}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.sm },
  tile: {
    flex: 1,
    minWidth: 0,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xxs,
    paddingHorizontal: Space.xs,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs, textAlign: 'center' },
});
