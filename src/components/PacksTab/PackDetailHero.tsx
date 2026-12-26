/**
 * Compact pack card on top of the pack view: cover, name and count in one row, then the one big
 * WhatsApp button. It says what it does: orange "In WhatsApp aktualisieren" with what is still
 * missing ("3 neue Sticker noch nicht drin"), or light "In WhatsApp aktuell ✓" when nothing is.
 * An empty pack has nothing to send: the button rests until the first sticker is in.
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
import { changesLabel, smallPackHint } from '../../app/waSyncedMath';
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
  /** Stickers on screen (without the ones just deleted); defaults to the pack's own count. */
  count?: number;
}

const COVER = 48;
const WA_ICON = 22;

/** The one big WhatsApp button: what it does, and what is still missing. */
export function WhatsAppButton({ pack, onActivate, count = pack.realStickerCount }: PackDetailHeroProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const changes = usePackChanges(pack);
  const empty = count === 0;
  const hint = smallPackHint(count);
  const upToDate = !empty && pack.addedToWhatsApp && changes !== null && changes.added === 0 && changes.removed === 0;
  const title = !pack.addedToWhatsApp
    ? 'Zu WhatsApp hinzufügen'
    : upToDate
      ? 'In WhatsApp aktuell'
      : 'In WhatsApp aktualisieren';
  const sub = empty
    ? 'Geht, sobald ein Sticker im Pack ist'
    : !pack.addedToWhatsApp
      ? 'Das Pack ist noch nicht in WhatsApp'
      : upToDate
        ? ''
        : changesLabel(changes);
  /** Light instead of orange: nothing to do here right now. */
  const calm = upToDate || empty;

  const synced = useSharedValue(calm ? 1 : 0);
  const prevCalm = useRef(calm);
  useEffect(() => {
    if (prevCalm.current === calm) {
      if (reduceMotion) {
        cancelAnimation(synced);
        synced.set(calm ? 1 : 0);
      }
      return;
    }
    prevCalm.current = calm;
    const target = calm ? 1 : 0;
    cancelAnimation(synced);
    synced.set(reduceMotion ? target : quickGlide(target));
  }, [calm, reduceMotion, synced]);

  const bgStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(synced.get(), [0, 1], [colors.accent, colors.segment]),
  }));
  const fgStyle = useAnimatedStyle(() => ({
    color: interpolateColor(synced.get(), [0, 1], [colors.accentOn, colors.textPrimary]),
  }));

  return (
    <View style={styles.waWrap}>
      <PressableScale
        onPress={onActivate}
        disabled={empty}
        accessibilityState={{ disabled: empty }}
        accessibilityRole="button"
        accessibilityLabel={sub ? `${title}, ${sub}` : title}
        style={[styles.wa, bgStyle, empty && styles.waResting]}
      >
        <IconSwap iconKey={upToDate ? 'synced' : 'pending'} effect="pop">
          <WhatsappLogo
            size={WA_ICON}
            color={calm ? colors.textPrimary : colors.accentOn}
            weight={calm ? 'regular' : 'fill'}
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
      {hint ? <Text style={[styles.hint, { color: colors.textSecondary }]}>{hint}</Text> : null}
    </View>
  );
}

export const PackDetailHero: React.FC<PackDetailHeroProps> = ({ pack, onActivate, count = pack.realStickerCount }) => {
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
            {pack.animated ? 'Animiert' : 'Statisch'} · {count} von 30
          </Text>
        </View>
      </View>

      <WhatsAppButton pack={pack} onActivate={onActivate} count={count} />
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
  waWrap: { gap: Space.sm },
  wa: {
    minHeight: 56,
    borderRadius: Radii.lg,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  waResting: { opacity: 0.6 },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: FontSize.sm * 1.4 },
  waText: { flex: 1, minWidth: 0 },
  waTitle: { fontFamily: Fonts.bold, fontSize: FontSize.md },
  waSub: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
