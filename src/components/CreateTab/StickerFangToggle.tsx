/** Sticker-Magnet pill in the header: switches capture on and off with the „Einsaugen“ animation. */
import React from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { ContentLayout, Fonts, FontSize, HeaderLayout, Motion, Radii, Space } from '../../theme';
import { useLabelSize, useNarrow } from '../ui/narrow';
import { StickerFangIcon } from '../ui';
import { LabelText } from '../ui/Text';
import { MagnetParticles } from './MagnetParticles';
import { MagnetSwallowText } from './MagnetSwallowText';
import { useMagnetAttract } from './useMagnetAttract';

interface StickerFangToggleProps {
  running: boolean;
  /** Not drawn right now: the particle stream rests. */
  unseen?: boolean;
  onToggle: () => void;
}

const HEIGHT = HeaderLayout.row;
const BADGE = 44;
const ICON = 22;
const TITLE = 'Sticker-Magnet';
const STATE_OFF = 'AUS · tippen zum Starten';
const STATE_ON = 'AN · tippen zum Stoppen';
/** Narrow windows: only the state, so nothing is cut off. */
const SHORT_OFF = 'AUS';
const SHORT_ON = 'AN';
/** Turned magnet: its poles sit this far right of the icon centre (dp). */
const POLE_OFFSET = 6;
/** Pole position in the pill, and relative to the text block that starts after badge and gap. */
const POLE_X = Space.sm + BADGE / 2 + POLE_OFFSET;
const POLE_IN_TEXT = POLE_X - (Space.sm + BADGE + Space.sm);
/** The furthest particle starts this far right of the poles. */
const STREAM_REACH = 230;
/** The new state text glides in from this far right. */
const ARRIVE_SHIFT = Motion.contentShift / 2;

/**
 * Large pill in the header that switches "Sticker-Magnet" on and off (Variante A „Einsaugen“):
 * switching on turns the magnet 45° so its poles face the text, it clicks into place, the text is
 * pulled into the poles and a stream of particles keeps flowing in while it runs. Switching off
 * turns it back and releases the old text. Glass with a white magnet button while off, solid white with orange content while on.
 */
export const StickerFangToggle: React.FC<StickerFangToggleProps> = ({ running, unseen = false, onToggle }) => {
  const { colors } = useTheme();
  const fit = useLabelSize();
  const narrow = useNarrow();
  const stateOff = narrow ? SHORT_OFF : STATE_OFF;
  const m = useMagnetAttract(running, Math.max(TITLE.length, stateOff.length), unseen);
  const titleSize = { fontSize: fit(FontSize.xl) };
  const stateSize = { fontSize: fit(FontSize.sm) };
  const pillWidth = useSharedValue(0);

  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: colors.glassOnAccent,
    borderColor: interpolateColor(m.on.get(), [0, 1], [colors.glassOnAccentBorder, colors.headerButton]),
  }));
  const fillStyle = useAnimatedStyle(() => {
    const progress = m.on.get();
    const w = pillWidth.get();
    return {
      opacity: w > 0 ? (progress > 0.001 ? 1 : 0) : progress,
      transform: [{ translateX: w > 0 ? (1 - progress) * w : 0 }],
    };
  });
  const badgeStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(m.on.get(), [0, 1], [colors.headerIconSurface, colors.accent]),
    borderColor: interpolateColor(m.on.get(), [0, 1], [colors.headerIconBorder, colors.accent]),
    transform: [{ scaleX: m.click.get() }, { scaleY: 1 - (1 - m.click.get()) / 2 }],
  }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${m.turn.get()}deg` }] }));
  const arriveStyle = useAnimatedStyle(() => ({
    opacity: m.shown.get(),
    transform: [{ translateX: (1 - m.shown.get()) * ARRIVE_SHIFT }],
  }));

  return (
    <PressableScale
      onPress={() => {
        haptic(running ? 'toggleOff' : 'toggleOn');
        if (!running) setTimeout(() => haptic('snap'), Motion.magnetClickMs);
        onToggle();
      }}
      accessibilityRole="switch"
      accessibilityState={{ checked: running }}
      accessibilityLabel="Sticker-Magnet"
      onLayout={(e: LayoutChangeEvent) => pillWidth.set(e.nativeEvent.layout.width)}
      style={[styles.pill, pillStyle]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.fill, { backgroundColor: colors.headerButton }, fillStyle]}
      />
      <MagnetParticles
        loop={m.loop}
        visible={m.stream}
        x={POLE_X}
        y={HEIGHT / 2}
        reach={STREAM_REACH}
        color={colors.accent}
      />
      <Animated.View style={[styles.badge, badgeStyle]}>
        <Animated.View style={iconStyle}>
          <StickerFangIcon
            size={ICON}
            color={running ? colors.headerIconOn : colors.headerIcon}
          />
        </Animated.View>
      </Animated.View>

      <View style={styles.texts}>
        <MagnetSwallowText
          pull={m.pull}
          poleX={POLE_IN_TEXT}
          lines={[
            { text: TITLE, style: [styles.title, titleSize, { color: colors.headerText }] },
            { text: stateOff, style: [styles.state, stateSize, { color: colors.headerText }] },
          ]}
        />
        <Animated.View style={[styles.arrive, arriveStyle]} pointerEvents="none">
          <LabelText style={[styles.title, titleSize, { color: colors.headerButtonText }]}>
            {TITLE}
          </LabelText>
          <LabelText style={[styles.state, stateSize, { color: colors.headerButtonText }]}>
            {narrow ? SHORT_ON : STATE_ON}
          </LabelText>
        </Animated.View>
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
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
  fill: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radii.pill,
  },
  badge: {
    borderWidth: 1,
    width: BADGE,
    height: BADGE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, justifyContent: 'center' },
  arrive: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  title: { fontFamily: Fonts.bold },
  state: { fontFamily: Fonts.semibold },
});
