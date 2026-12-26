/**
 * Compact pack card on top of the pack view: cover, name and count in one row, then the one big
 * WhatsApp button. It says what it does: orange "In WhatsApp aktualisieren" with what is still
 * missing ("3 neue Sticker noch nicht drin"), or light "In WhatsApp aktuell ✓" when nothing is.
 * Other apps go through the share button in the header (no second row here, Flori 2026-12-07).
 */
import React, { useEffect, useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  interpolateColor,
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { changesLabel } from '../../app/waSyncedMath';
import { usePackChanges } from '../../app/waSynced';
import { Check, WhatsappLogo } from '../../icons';
import { IconSwap, popIn, PressableScale, quickGlide, shrinkOut } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, MAX_FONT_SCALE, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { Card } from '../ui';
import { Text } from '../ui/Text';
import { stickerStillUri } from './stickerUri';

interface PackDetailHeroProps {
  pack: StickerPackInfo;
  onActivate: () => void;
}

const COVER = 48;
const WA_ICON = 22;

/** The one big WhatsApp button: what it does, and what is still missing. */
export function WhatsAppButton({ pack, onActivate }: PackDetailHeroProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const changes = usePackChanges(pack);
  const upToDate = pack.addedToWhatsApp && changes !== null && changes.added === 0 && changes.removed === 0;
  const title = !pack.addedToWhatsApp
    ? 'Zu WhatsApp hinzufügen'
    : upToDate
      ? 'In WhatsApp aktuell'
      : 'In WhatsApp aktualisieren';
  const sub = !pack.addedToWhatsApp ? 'Das Pack ist noch nicht in WhatsApp' : upToDate ? '' : changesLabel(changes);

  const synced = useSharedValue(upToDate ? 1 : 0);
  const prevUpToDate = useRef(upToDate);
  useEffect(() => {
    if (prevUpToDate.current === upToDate) {
      if (reduceMotion) {
        cancelAnimation(synced);
        synced.set(upToDate ? 1 : 0);
      }
      return;
    }
    prevUpToDate.current = upToDate;
    const target = upToDate ? 1 : 0;
    cancelAnimation(synced);
    synced.set(reduceMotion ? target : quickGlide(target));
  }, [upToDate, reduceMotion, synced]);

  const bgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(synced.get(), [0, 1], [colors.accent, colors.segment]),
  }));
  const fgStyle = useAnimatedStyle(() => ({
    color: interpolateColor(synced.get(), [0, 1], [colors.accentOn, colors.textPrimary]),
  }));

  return (
    <PressableScale
      onPress={onActivate}
      accessibilityRole="button"
      accessibilityLabel={sub ? `${title}, ${sub}` : title}
      style={[styles.wa, bgStyle]}
    >
      <IconSwap iconKey={upToDate ? 'synced' : 'pending'} effect="pop">
        <WhatsappLogo
          size={WA_ICON}
          color={upToDate ? colors.textPrimary : colors.accentOn}
          weight={upToDate ? 'regular' : 'fill'}
        />
      </IconSwap>
      <View style={styles.waText}>
        <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.waTitle, fgStyle]} numberOfLines={1}>
          {title}
        </Animated.Text>
        {sub ? (
          <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.waSub, fgStyle]} numberOfLines={1}>
            {sub}
          </Animated.Text>
        ) : null}
      </View>
      <LayoutAnimationConfig skipEntering>
        {upToDate ? (
          <Animated.View
            entering={reduceMotion ? undefined : popIn}
            exiting={reduceMotion ? undefined : shrinkOut}
          >
            <Check size={WA_ICON - 4} color={colors.success} weight="bold" />
          </Animated.View>
        ) : null}
      </LayoutAnimationConfig>
    </PressableScale>
  );
}

export const PackDetailHero: React.FC<PackDetailHeroProps> = ({ pack, onActivate }) => {
  const { colors } = useTheme();
  const cover = pack.stickers.find((s) => !s.isPlaceholder);
  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.cover, { backgroundColor: colors.segment }]}>
          {cover && (
            <Image source={{ uri: stickerStillUri(cover) }} style={styles.coverImg} resizeMode="contain" />
          )}
        </View>
        <View style={styles.titleCol}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {pack.name}
          </Text>
          <Text style={[styles.meta, { color: colors.textSecondary }]}>
            {pack.animated ? 'Animiert' : 'Statisch'} · {pack.realStickerCount} von 30
          </Text>
        </View>
      </View>

      <WhatsAppButton pack={pack} onActivate={onActivate} />
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { padding: Space.md, gap: Space.md },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  cover: { width: COVER, height: COVER, borderRadius: Radii.md, padding: Space.xxs, overflow: 'hidden' },
  coverImg: { width: '100%', height: '100%' },
  titleCol: { flex: 1, minWidth: 0, gap: Space.xxs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.lg },
  meta: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  wa: {
    minHeight: 56,
    borderRadius: Radii.lg,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  waText: { flex: 1, minWidth: 0 },
  waTitle: { fontFamily: Fonts.bold, fontSize: FontSize.md },
  waSub: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
