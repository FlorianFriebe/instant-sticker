/** Pack in "Wohin damit?": four large still pictures fill the card, name and count below. */
import { Image, StyleSheet, View } from 'react-native';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { stickerStillUri } from '../PacksTab/stickerUri';
import { Text } from '../ui/Text';
import { PACK_PADDING } from './saveFlowLayout';

const GAP = 3;
const DIMMED = 0.45;

interface PackCardProps {
  name: string;
  /** e.g. "24 von 30". */
  subtitle: string;
  stickers: StickerItemInfo[];
  /** Side of the 2 × 2 pictures. */
  mosaic: number;
  selected: boolean;
  /** Full packs are pale but can still be tapped. */
  dimmed?: boolean;
  onPress?: () => void;
}

export function PackCard({ name, subtitle, stickers, mosaic, selected, dimmed = false, onPress }: PackCardProps) {
  const { colors } = useTheme();
  const shown = stickers.filter((s) => !s.isPlaceholder).slice(0, 4);
  const cell = { width: (mosaic - GAP) / 2, height: (mosaic - GAP) / 2, backgroundColor: colors.segmentOn };
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${subtitle}`}
      accessibilityState={{ selected }}
      style={[styles.card, { backgroundColor: colors.segment, opacity: dimmed ? DIMMED : 1 }]}
    >
      <View style={[styles.mosaic, { width: mosaic, height: mosaic }]}>
        {[0, 1, 2, 3].map((i) => {
          const sticker = shown[i];
          return (
            <View key={i} style={[styles.cell, cell]}>
              {sticker && <Image source={{ uri: stickerStillUri(sticker) }} style={styles.picture} resizeMode="contain" />}
            </View>
          );
        })}
      </View>
      <View style={[styles.text, { width: mosaic }]}>
        <Text numberOfLines={1} style={[styles.name, { color: colors.textPrimary }]}>{name}</Text>
        <Text numberOfLines={1} style={[styles.sub, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { padding: PACK_PADDING, borderRadius: Radii.xl },
  mosaic: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: { borderRadius: Radii.control, padding: Space.xs, overflow: 'hidden' },
  picture: { width: '100%', height: '100%' },
  text: { paddingTop: Space.sm, paddingHorizontal: Space.xxs, gap: Space.xxs },
  name: { fontFamily: Fonts.semibold, fontSize: FontSize.md, lineHeight: FontSize.md * 1.3 },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.3 },
});
