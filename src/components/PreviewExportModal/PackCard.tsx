import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Check } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { stickerStillUri } from '../PacksTab/stickerUri';

interface PackCardProps {
  name: string;
  /** e.g. "24 von 30". */
  subtitle: string;
  stickers: StickerItemInfo[];
  selected: boolean;
  onPress?: () => void;
}

const MOSAIC = 44;
const TILE = (MOSAIC - 3) / 2;
const BADGE = 22;

/** Selectable pack tile: 2×2 mosaic of its first stickers, name and count. */
export const PackCard: React.FC<PackCardProps> = ({
  name,
  subtitle,
  stickers,
  selected,
  onPress,
}) => {
  const { colors } = useTheme();
  const thumbs = stickers.filter((s) => !s.isPlaceholder).slice(0, 4);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.card,
        { backgroundColor: colors.segment },
        selected && { borderColor: colors.accent },
      ]}
    >
      <View style={styles.mosaic}>
        {[0, 1, 2, 3].map((i) => {
          const st = thumbs[i];
          return st ? (
            <Image
              key={i}
              source={{ uri: stickerStillUri(st) }}
              style={[styles.tile, { backgroundColor: colors.segmentOn }]}
            />
          ) : (
            <View key={i} style={[styles.tile, { backgroundColor: colors.segmentOn }]} />
          );
        })}
      </View>
      <Text numberOfLines={1} style={[styles.name, { color: colors.textPrimary }]}>
        {name}
      </Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>{subtitle}</Text>
      {selected && (
        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
          <Check size={13} color={colors.accentOn} weight="bold" />
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 132,
    padding: Space.sm + 2,
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: Space.xs + 2,
  },
  mosaic: {
    width: MOSAIC,
    height: MOSAIC,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.xxs,
  },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: Radii.sm - 2,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.body,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.xs,
  },
  badge: {
    position: 'absolute',
    right: Space.sm,
    top: Space.sm,
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
