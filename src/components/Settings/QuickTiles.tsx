/**
 * Four quick tiles at the top of the settings, like Android's quick settings: Sticker-Magnet,
 * Aussehen (System → Hell → Dunkel), Vibration and Google-Drive-Sync. On = orange.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { CircleHalf, CloudCheck, Moon, Sun, Vibrate } from '../../icons';
import { IconSwap, PressableScale, quickGlide, toggleHaptic, useHapticsSetting } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { StickerFangIcon } from '../ui';
import { Text } from '../ui/Text';
import { appearanceWord, nextAppearance } from './settingsSummary';

const ICON = 22;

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
  displayLabel?: string;
  on: boolean;
  iconKey?: string | number | boolean;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  /** A tile with three states (Aussehen) is never orange. */
  role?: 'switch' | 'button';
  height: number;
}

function Tile({ label, displayLabel = label, on, iconKey = on, icon, onPress, height, role = 'switch' }: TileProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const active = useSharedValue(on ? 1 : 0);
  React.useEffect(() => {
    const target = on ? 1 : 0;
    active.set(reduceMotion ? target : quickGlide(target));
  }, [active, on, reduceMotion]);
  const bgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(active.get(), [0, 1], [colors.card, colors.accent]),
  }));
  const fg = on ? Brand.white : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'switch' ? { checked: on } : undefined}
      style={[styles.tile, { height }, bgStyle]}
    >
      <IconSwap iconKey={iconKey} effect={role === 'button' ? 'spin' : 'pop'}>
        {icon(fg)}
      </IconSwap>
      <Text numberOfLines={1} style={[styles.label, { color: fg }]}>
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
    <Tile
      key="magnet"
      height={height}
      label={magnetOn ? 'Magnet an' : 'Magnet aus'}
      displayLabel="Magnet"
      on={magnetOn}
      icon={(c) => <StickerFangIcon size={ICON} color={c} variant={magnetOn ? 'filled' : 'outline'} />}
      onPress={() => {
        toggleHaptic(!magnetOn);
        onToggleMagnet();
      }}
    />,
    <Tile
      key="appearance"
      height={height}
      label={appearanceWord(mode)}
      on={false}
      iconKey={mode}
      role="button"
      icon={(c) => <ModeIcon size={ICON} color={c} weight="bold" />}
      onPress={() => setMode(nextAppearance(mode))}
    />,
    <Tile
      key="vibration"
      height={height}
      label={hapticsOn ? 'Vibration an' : 'Vibration aus'}
      displayLabel="Vibration"
      on={hapticsOn}
      icon={(c) => <Vibrate size={ICON} color={c} weight="bold" />}
      // The vibration switch plays its own feedback (only when it turns on).
      onPress={() => setHapticsOn(!hapticsOn)}
    />,
    <Tile
      key="sync"
      height={height}
      label={syncOn ? 'Sync an' : 'Sync aus'}
      displayLabel="Sync"
      on={syncOn}
      icon={(c) => <CloudCheck size={ICON} color={c} weight="bold" />}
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
    gap: Space.xs,
    paddingHorizontal: Space.xs,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs, textAlign: 'center' },
});
