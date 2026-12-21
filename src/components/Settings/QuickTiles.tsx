/**
 * Four quick tiles at the top of the settings, like Android's quick settings: Sticker-Magnet,
 * Aussehen (System → Hell → Dunkel), Vibration and Google-Drive-Sync. On = orange.
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type AnimatedStyle,
} from 'react-native-reanimated';
import { ArrowsClockwise, CircleHalf, CloudCheck, Moon, Sun, Vibrate } from '../../icons';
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
  /** While Drive sync is running, the sync tile spins ArrowsClockwise. */
  syncBusy?: boolean;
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
  contentStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
}

function Tile({
  label,
  displayLabel = label,
  on,
  iconKey = on,
  icon,
  onPress,
  height,
  role = 'switch',
  contentStyle,
}: TileProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const active = useSharedValue(on ? 1 : 0);
  useEffect(() => {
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
      <Animated.View style={[styles.tileContent, contentStyle]}>
        <IconSwap iconKey={iconKey} effect={role === 'button' ? 'spin' : 'pop'}>
          {icon(fg)}
        </IconSwap>
        <Text numberOfLines={1} style={[styles.label, { color: fg }]}>
          {displayLabel}
        </Text>
      </Animated.View>
    </PressableScale>
  );
}

export function QuickTiles({
  magnetOn,
  onToggleMagnet,
  syncOn,
  syncBusy = false,
  onSync,
  start,
  count,
  height,
}: QuickTilesProps) {
  const { mode, setMode } = useTheme();
  const [hapticsOn, setHapticsOn] = useHapticsSetting();
  const reduceMotion = useReducedMotion();

  const prevHaptics = useRef(hapticsOn);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    const wasOn = prevHaptics.current;
    prevHaptics.current = hapticsOn;
    if (reduceMotion) {
      cancelAnimation(shakeX);
      shakeX.set(0);
      return;
    }
    if (!wasOn && hapticsOn) {
      cancelAnimation(shakeX);
      const dp = Motion.tileShakeDp;
      const step = Motion.tileShakeStepMs;
      const small = Math.round((dp * 2) / 3);
      shakeX.set(
        withSequence(
          withTiming(-dp, { duration: step }),
          withTiming(dp, { duration: step }),
          withTiming(-small, { duration: step }),
          withTiming(small, { duration: step }),
          withTiming(0, { duration: step }),
        ),
      );
    } else if (!hapticsOn) {
      cancelAnimation(shakeX);
      shakeX.set(0);
    }
  }, [hapticsOn, reduceMotion, shakeX]);

  const vibrationContentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.get() }],
  }));

  const prevSyncBusy = useRef(syncBusy);
  const syncSpin = useSharedValue(0);

  useEffect(() => {
    const wasBusy = prevSyncBusy.current;
    prevSyncBusy.current = syncBusy;
    if (reduceMotion) {
      cancelAnimation(syncSpin);
      syncSpin.set(0);
      return;
    }
    if (syncBusy) {
      cancelAnimation(syncSpin);
      const startDeg = syncSpin.get() % 360;
      syncSpin.set(startDeg);
      syncSpin.set(
        withRepeat(
          withTiming(startDeg + 360, { duration: Motion.syncSpinMs, easing: Easing.linear }),
          -1,
          false,
        ),
      );
    } else if (wasBusy) {
      cancelAnimation(syncSpin);
      const currentDeg = syncSpin.get() % 360;
      syncSpin.set(currentDeg);
      syncSpin.set(
        quickGlide(360, (finished) => {
          'worklet';
          if (finished) syncSpin.set(0);
        }),
      );
    }
  }, [reduceMotion, syncBusy, syncSpin]);

  const syncSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${syncSpin.get()}deg` }],
  }));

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
      contentStyle={vibrationContentStyle}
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
      iconKey={syncBusy ? 'busy' : syncOn}
      icon={(c) =>
        syncBusy ? (
          <Animated.View style={syncSpinStyle}>
            <ArrowsClockwise size={ICON} color={c} weight="bold" />
          </Animated.View>
        ) : (
          <CloudCheck size={ICON} color={c} weight="bold" />
        )
      }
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
    paddingHorizontal: Space.xs,
  },
  tileContent: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs, textAlign: 'center' },
});
