/**
 * Tablet (P2): the open pack like an album. A column on the left with the pack's symbol large
 * (its icon in WhatsApp's sticker bar), name, fill bar, the WhatsApp button and all other buttons
 * one under the other; the sticker grid fills the right.
 */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CaretLeft } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { GlassButton } from '../ui';
import { Text } from '../ui/Text';
import { FillBar } from './PackCard';
import { WhatsAppButton } from './PackDetailHero';
import { stickerStillUri } from './stickerUri';

/** Width of the info column. */
export const INFO_COLUMN = 280;

interface PackInfoColumnProps {
  pack: StickerPackInfo;
  onActivate: () => void;
  onBack: () => void;
  /** Stickers on screen (without the ones just deleted). */
  count: number;
  /** Round header buttons (select, share, edit), in a row under the WhatsApp button. */
  buttons: React.ReactNode;
}

export function PackInfoColumn({ pack, onActivate, onBack, count, buttons }: PackInfoColumnProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const first = pack.stickers.find((s) => !s.isPlaceholder);
  const symbol = pack.trayUri ? `${pack.trayUri}?v=${pack.imageDataVersion}` : first ? stickerStillUri(first) : null;
  return (
    <View style={[styles.column, { backgroundColor: colors.segment, paddingTop: insets.top + Space.md }]}>
      <GlassButton
        icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
        onPress={onBack}
        accessibilityLabel="Zurück zu den Packs"
        size={44}
      />
      <View style={[styles.symbol, { backgroundColor: colors.card }]}>
        {symbol ? <Image source={{ uri: symbol }} style={styles.symbolImg} resizeMode="contain" /> : null}
      </View>
      <View style={styles.texts}>
        <Text numberOfLines={2} style={[styles.name, { color: colors.textPrimary }]}>
          {pack.name}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {pack.animated ? 'Animiert' : 'Statisch'} · {count} von 30
        </Text>
      </View>
      <FillBar count={count} />
      <WhatsAppButton pack={pack} onActivate={onActivate} count={count} />
      <View style={styles.buttons}>{buttons}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { width: INFO_COLUMN, padding: Space.lg, gap: Space.md },
  symbol: { width: '100%', aspectRatio: 1, borderRadius: Radii.xl, padding: Space.lg, overflow: 'hidden' },
  symbolImg: { width: '100%', height: '100%' },
  texts: { gap: Space.xxs },
  name: { fontFamily: Fonts.bold, fontSize: FontSize.xl },
  meta: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
});
