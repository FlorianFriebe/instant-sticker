import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { haptic, PressableScale, glide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { ContentLayout, Fonts, FontSize, HeaderLayout, Motion, Radii, Space } from '../../theme';
import { StickerFangIcon } from '../ui';

interface StickerFangToggleProps {
  running: boolean;
  onToggle: () => void;
}

const HEIGHT = HeaderLayout.row;
const BADGE = 44;
/** The icon circle pops up from slightly smaller when switching on. */
const BADGE_OFF_SCALE = 0.9;

/**
 * Large pill in the header that switches "Sticker-Magnet" on and off.
 * The whole pill is the switch: glass while off, solid white with orange content while on.
 * The fill springs between both states, with a toggle haptic on tap.
 */
export const StickerFangToggle: React.FC<StickerFangToggleProps> = ({ running, onToggle }) => {
  const { colors } = useTheme();
  const fg = running ? colors.accent : colors.headerText;
  const on = useSharedValue(running ? 1 : 0);
  useEffect(() => {
    on.set(glide(running ? 1 : 0));
  }, [running, on]);

  // L1: while Sticker-Magnet listens, a calm radar wave leaves the icon every few seconds.
  const wave = useSharedValue(0);
  useEffect(() => {
    if (!running) {
      cancelAnimation(wave);
      wave.set(0);
      return;
    }
    wave.set(
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: Motion.radarWaveMs }),
          withDelay(Motion.radarPauseMs, withTiming(0, { duration: 0 }))
        ),
        -1
      )
    );
    return () => cancelAnimation(wave);
  }, [running, wave]);
  const waveStyle = useAnimatedStyle(() => ({
    opacity: wave.get() === 0 ? 0 : 0.6 * (1 - wave.get()),
    transform: [{ scale: 1 + (Motion.radarWaveScale - 1) * wave.get() }],
  }));
  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [colors.glassOnAccent, colors.headerButton]),
    borderColor: interpolateColor(on.get(), [0, 1], [colors.glassOnAccentBorder, colors.headerButton]),
  }));
  const badgeStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], ['transparent', colors.accent]),
    borderColor: interpolateColor(on.get(), [0, 1], [colors.glassOnAccentBorder, colors.accent]),
    transform: [{ scale: BADGE_OFF_SCALE + (1 - BADGE_OFF_SCALE) * on.get() }],
  }));
  return (
    <PressableScale
      onPress={() => {
        haptic(running ? 'toggleOff' : 'toggleOn');
        onToggle();
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: running }}
      accessibilityLabel="Sticker-Magnet"
      style={[styles.pill, pillStyle]}
    >
      <View>
        <Animated.View pointerEvents="none" style={[styles.wave, { borderColor: colors.accent }, waveStyle]} />
        <Animated.View style={[styles.badge, badgeStyle]}>
          {/* U3: the icon turns away and the new state turns in. */}
          <Animated.View key={running ? 'on' : 'off'} entering={iconSwapIn}>
            <StickerFangIcon
              size={22}
              color={running ? colors.accentOn : colors.headerText}
              variant={running ? 'filled' : 'outline'}
            />
          </Animated.View>
        </Animated.View>
      </View>

      <View style={styles.texts}>
        <Text style={[styles.title, { color: fg }]} numberOfLines={1}>
          Sticker-Magnet
        </Text>
        <Text style={[styles.state, { color: fg }]} numberOfLines={1}>
          {running ? 'AN · tippen zum Stoppen' : 'AUS · tippen zum Starten'}
        </Text>
      </View>
    </PressableScale>
  );
};

/** Entering animation of a swapped icon (U3): turns in from a quarter turn, from half size. */
function iconSwapIn() {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ rotate: '-90deg' }, { scale: 0.5 }] },
    animations: {
      opacity: glide(1),
      transform: [{ rotate: glide('0deg') }, { scale: glide(1) }],
    },
  };
}

const styles = StyleSheet.create({
  wave: {
    position: 'absolute',
    width: BADGE,
    height: BADGE,
    borderRadius: Radii.pill,
    borderWidth: 2,
  },
  pill: {
    overflow: 'hidden',
    flex: 1,
    maxWidth: ContentLayout.buttonsMaxWidth,
    height: HEIGHT,
    borderRadius: Radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.sm,
    paddingRight: Space.lg,
  },
  badge: {
    borderWidth: 1,
    width: BADGE,
    height: BADGE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1 },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.xl },
  state: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, opacity: 0.85 },
});
