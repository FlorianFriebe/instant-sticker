import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowsClockwise, DotsThreeOutline, ImageSquare, Plus, TelegramLogo } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import type { ExportShortcut } from '../share/shareLogic';
import { Button, Card } from '../ui';
import { StatusPill } from './StatusPill';

interface PackDetailHeroProps {
  pack: StickerPackInfo;
  onActivate: () => void;
  /** The pack for other apps: Telegram import, gallery or any other app. */
  onExport: (kind: ExportShortcut) => void;
}

const EXPORT_ICON = 18;

/** Pack card on top of the detail view: preview, name, meta, WhatsApp status and sync actions. */
export const PackDetailHero: React.FC<PackDetailHeroProps> = ({ pack, onActivate, onExport }) => {
  const { colors } = useTheme();
  const cover = pack.stickers.find((s) => !s.isPlaceholder);
  const hasStickers = pack.realStickerCount > 0;
  const exports: { kind: ExportShortcut; label: string; icon: React.ReactNode }[] = [
    { kind: 'telegram', label: 'Telegram', icon: <TelegramLogo size={EXPORT_ICON} color={colors.textPrimary} /> },
    { kind: 'gallery', label: 'Galerie', icon: <ImageSquare size={EXPORT_ICON} color={colors.textPrimary} /> },
    { kind: 'other', label: 'Andere', icon: <DotsThreeOutline size={EXPORT_ICON} color={colors.textPrimary} /> },
  ];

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

      {hasStickers ? (
        <View style={styles.exportRow}>
          <Text style={[styles.exportLabel, { color: colors.textSecondary }]}>Auch für</Text>
          {exports.map((e) => (
            <Pressable
              key={e.kind}
              onPress={() => onExport(e.kind)}
              accessibilityRole="button"
              accessibilityLabel={`Pack für ${e.label} exportieren`}
              style={({ pressed }) => [
                styles.exportChip,
                { backgroundColor: colors.segment, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              {e.icon}
              <Text style={[styles.exportText, { color: colors.textPrimary }]} numberOfLines={1}>
                {e.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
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
  exportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  exportLabel: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    marginRight: Space.xxs,
  },
  exportChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.xs,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
  },
  exportText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
  },
});
