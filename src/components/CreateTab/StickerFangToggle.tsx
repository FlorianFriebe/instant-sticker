import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { StickerFangIcon } from '../ui';

interface StickerFangToggleProps {
  running: boolean;
  onToggle: () => void;
}

/** Height of the pill; it sets the height of the home header. */
export const STICKER_FANG_HEIGHT = 60;
const HEIGHT = STICKER_FANG_HEIGHT;
const BADGE = 44;
/** The icon circle pops up from slightly smaller when switching on. */
const BADGE_OFF_SCALE = 0.9;

/**
 * Large pill in the header that switches "Sticker-Fang" on and off.
 * The whole pill is the switch: glass while off, solid white with orange content while on.
 * The fill springs between both states, with a toggle haptic on tap.
 */
export const StickerFangToggle: React.FC<StickerFangToggleProps> = ({ running, onToggle }) => {
  const { colors } = useTheme();
  const fg = running ? colors.accent : colors.headerText;
  const on = useSharedValue(running ? 1 : 0);
  useEffect(() => {
    on.set(withSpring(running ? 1 : 0, Motion.heavy));
  }, [running, on]);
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
      accessibilityLabel="Sticker-Fang"
      style={[styles.pill, pillStyle]}
    >
      <Animated.View style={[styles.badge, badgeStyle]}>
        <StickerFangIcon
          size={22}
          color={running ? colors.accentOn : colors.headerText}
          strokeWidth={running ? 2 : 1.6}
        />
      </Animated.View>

      <View style={styles.texts}>
        <Text style={[styles.title, { color: fg }]} numberOfLines={1}>
          Sticker-Fang
        </Text>
        <Text style={[styles.state, { color: fg }]} numberOfLines={1}>
          {running ? 'AN · tippen zum Stoppen' : 'AUS · tippen zum Starten'}
        </Text>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  pill: {
    flex: 1,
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
