import React, { useEffect, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Check, Stack } from '../../icons';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { glide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Confetti, RollingNumber } from '../ui';
import { MAX_STICKERS_PER_PACK } from './packLimits';
import { StickerFrames } from './StickerFrames';

const ART = 200;
const BADGE = 46;
const FLY = 72;
const COUNT_LINE = FontSize.md * 1.4;

interface SavedHeroProps {
  packName: string;
  /** Stickers in the pack including this one. */
  countAfter: number;
  frames: string[];
  activeFrameIdx: number;
}

/**
 * Top of the success sheet (E3): the sticker large, then a small copy of it
 * flies into the pack chip below, whose counter rolls up by one. The first
 * sticker of a pack and the one that fills it also burst confetti (E5).
 */
export const SavedHero: React.FC<SavedHeroProps> = ({ packName, countAfter, frames, activeFrameIdx }) => {
  const { colors } = useTheme();
  const [count, setCount] = useState(Math.max(0, countAfter - 1));
  const [burst, setBurst] = useState(0);
  const [artBox, setArtBox] = useState<{ x: number; y: number } | null>(null);
  const [chipBox, setChipBox] = useState<{ x: number; y: number } | null>(null);
  const flight = useSharedValue(0);
  const chipScale = useSharedValue(1);

  const landed = () => {
    setCount(countAfter);
    // The chip takes the sticker in: a short swell.
    chipScale.set(withSequence(withTiming(1.08, { duration: Motion.listItemMs / 2 }), glide(1)));
    if (countAfter === 1 || countAfter === MAX_STICKERS_PER_PACK) setBurst((b) => b + 1);
  };

  useEffect(() => {
    if (!artBox || !chipBox) return;
    flight.set(
      withDelay(
        Motion.flightDelayMs,
        withTiming(1, { duration: Motion.flightMs }, (done) => {
          if (done) scheduleOnRN(landed);
        })
      )
    );
    // Runs once both positions are known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artBox != null && chipBox != null]);

  const flyStyle = useAnimatedStyle(() => {
    const p = flight.get();
    if (!artBox || !chipBox) return { opacity: 0 };
    // Ease the path: quick start, gentle arrival, with a slight arc.
    const e = 1 - (1 - p) * (1 - p) * (1 - p);
    const x = artBox.x + (chipBox.x - artBox.x) * e;
    const y = artBox.y + (chipBox.y - artBox.y) * e - Math.sin(Math.PI * e) * Space.xl;
    return {
      opacity: p === 0 ? 0 : 1 - Math.max(0, (p - 0.85) / 0.15),
      transform: [{ translateX: x - FLY / 2 }, { translateY: y - FLY / 2 }, { scale: 1 - 0.75 * e }],
    };
  });
  const chipStyle = useAnimatedStyle(() => ({ transform: [{ scale: chipScale.get() }] }));

  const onArt = (e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    setArtBox({ x: x + width / 2, y: y + height / 2 });
  };
  const onChip = (e: LayoutChangeEvent) => {
    const { x, y, height } = e.nativeEvent.layout;
    setChipBox({ x: x + Space.md + Space.sm, y: y + height / 2 });
  };

  return (
    <View style={styles.hero}>
      <View onLayout={onArt}>
        <View style={[styles.art, { backgroundColor: colors.segment }]}>
          <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={ART} />
        </View>
        <View style={[styles.badge, { backgroundColor: colors.accent, borderColor: colors.sheet }]}>
          <Check size={22} color={colors.accentOn} weight="bold" />
        </View>
      </View>

      <Animated.View onLayout={onChip} style={[styles.chip, { backgroundColor: colors.segment }, chipStyle]}>
        <Stack size={16} color={colors.accent} weight="bold" />
        <Text style={[styles.chipName, { color: colors.textPrimary }]} numberOfLines={1}>
          {packName}
        </Text>
        <View style={styles.countRow}>
          <RollingNumber value={count} lineHeight={COUNT_LINE} style={[styles.count, { color: colors.textPrimary }]} />
          <Text style={[styles.count, { color: colors.textSecondary, lineHeight: COUNT_LINE }]}>
            /{MAX_STICKERS_PER_PACK}
          </Text>
        </View>
      </Animated.View>

      <Animated.View pointerEvents="none" style={[styles.fly, flyStyle]}>
        <StickerFrames frames={frames} activeFrameIdx={activeFrameIdx} size={FLY} />
      </Animated.View>
      <Confetti burst={burst} />
    </View>
  );
};

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: Space.md, paddingTop: Space.sm },
  art: { width: ART, height: ART, borderRadius: Radii.card, overflow: 'hidden' },
  badge: {
    position: 'absolute',
    right: -Space.sm,
    bottom: -Space.sm,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    maxWidth: '90%',
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
  },
  chipName: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  countRow: { flexDirection: 'row', alignItems: 'center' },
  count: { fontFamily: Fonts.semibold, fontSize: FontSize.md, fontVariant: ['tabular-nums'] },
  fly: { position: 'absolute', left: 0, top: 0, width: FLY, height: FLY, borderRadius: Radii.lg, overflow: 'hidden' },
});
