/** The pack the sticker goes into: picture, name, "7 von 30" and, once saved, a filling bar. */
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { Stack } from '../../icons';
import { glide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { stickerStillUri } from '../PacksTab/stickerUri';
import { RollingNumber } from '../ui';
import { Text } from '../ui/Text';
import { MAX_STICKERS_PER_PACK } from './packLimits';

const THUMB = 44;
const BAR = 8;
/** The name moves up by this much to make room for the bar. */
const LIFT = 9;
const COUNT_LINE = FontSize.body * 1.4;

interface PackLineProps {
  pack: StickerPackInfo | null;
  name: string;
  countBefore: number;
  countAfter: number;
  saved: boolean;
}

export function PackLine({ pack, name, countBefore, countAfter, saved }: PackLineProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const done = useSharedValue(saved ? 1 : 0);
  useEffect(() => {
    done.set(reduceMotion ? Number(saved) : glide(saved ? 1 : 0));
  }, [saved, done, reduceMotion]);

  const nameStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -LIFT * done.get() }] }));
  const barStyle = useAnimatedStyle(() => ({ opacity: done.get() }));
  const fillStyle = useAnimatedStyle(() => ({
    width: `${((countBefore + (countAfter - countBefore) * done.get()) / MAX_STICKERS_PER_PACK) * 100}%`,
  }));
  const first = pack?.stickers.find((s) => !s.isPlaceholder);
  const count = saved ? countAfter : countBefore;

  return (
    <View
      accessible
      accessibilityLabel={`${name}, ${count} von ${MAX_STICKERS_PER_PACK}`}
      style={styles.row}
    >
      <View style={[styles.thumb, { backgroundColor: colors.segment }]}>
        {first ? (
          <Image source={{ uri: stickerStillUri(first) }} style={styles.picture} resizeMode="contain" />
        ) : (
          <Stack size={22} color={colors.accent} weight="bold" />
        )}
      </View>
      <View style={styles.info}>
        <Animated.View style={[styles.names, nameStyle]}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.textPrimary }]}>{name}</Text>
          <View style={styles.count}>
            <RollingNumber value={count} lineHeight={COUNT_LINE} style={[styles.number, { color: colors.textSecondary }]} />
            <Text style={[styles.number, { color: colors.textSecondary, lineHeight: COUNT_LINE }]}>
              {` von ${MAX_STICKERS_PER_PACK}`}
            </Text>
          </View>
        </Animated.View>
        <Animated.View style={[styles.bar, { backgroundColor: colors.segment }, barStyle]}>
          <Animated.View style={[styles.fill, { backgroundColor: colors.accent }, fillStyle]} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: THUMB, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: Radii.control,
    padding: Space.xxs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  picture: { width: '100%', height: '100%' },
  info: { flex: 1, height: THUMB, justifyContent: 'center' },
  names: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  name: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  count: { flexDirection: 'row', alignItems: 'center' },
  number: { fontFamily: Fonts.regular, fontSize: FontSize.body, fontVariant: ['tabular-nums'] },
  bar: { position: 'absolute', left: 0, right: 0, bottom: Space.xs, height: BAR, borderRadius: Radii.pill, overflow: 'hidden' },
  fill: { height: BAR, borderRadius: Radii.pill },
});
