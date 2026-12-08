import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowsClockwise, Plus } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { Button, Card } from '../ui';
import { StatusPill } from './StatusPill';

interface PackDetailHeroProps {
  pack: StickerPackInfo;
  onActivate: () => void;
}

/**
 * Pack card on top of the detail view: preview, name, meta, WhatsApp status and the WhatsApp button.
 * Other apps go through the share button in the header (no second row here, Flori 2026-12-07).
 */
export const PackDetailHero: React.FC<PackDetailHeroProps> = ({ pack, onActivate }) => {
  const { colors } = useTheme();
  const cover = pack.stickers.find((s) => !s.isPlaceholder);

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.cover, { backgroundColor: colors.segment }]}>
          {cover && (
            <Image
              source={{ uri: `${cover.fileUri}?v=${cover.createdAt}` }}
              style={styles.coverImg}
              resizeMode="contain"
            />
          )}
        </View>
        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
            {pack.name}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {pack.animated ? 'Animiert' : 'Statisch'} · {pack.realStickerCount} von 30
          </Text>
        </View>
        <StatusPill active={pack.addedToWhatsApp} activeLabel="Aktiv in WA" pendingLabel="Ausstehend" />
      </View>

      <Button
        label={pack.addedToWhatsApp ? 'In WhatsApp aktualisieren' : 'In WhatsApp aktivieren'}
        onPress={onActivate}
        height={40}
        icon={
          pack.addedToWhatsApp ? (
            <ArrowsClockwise size={16} color={colors.accentOn} weight="bold" />
          ) : (
            <Plus size={16} color={colors.accentOn} weight="bold" />
          )
        }
      />

    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Space.md + 2,
    gap: Space.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  cover: {
    width: 64,
    height: 64,
    borderRadius: Radii.lg,
    padding: Space.xs,
    overflow: 'hidden',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: Space.xs - 1,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.title,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
  },
});
