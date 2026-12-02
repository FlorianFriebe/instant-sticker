import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CaretRight, DotsThree, DownloadSimple, Stack, TelegramLogo, WhatsappLogo } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { ShareFormat, ShareTarget, StickerItemInfo, StickerPackInfo } from '../../types';
import { BottomSheet, Button, Chip, SegmentedTabs } from '../ui';
import { formatKb } from './format';
import { MAX_STICKERS_PER_PACK } from '../PreviewExportModal/packLimits';
import { sharedStyles } from './sharedStyles';

const FORMATS: { value: ShareFormat; label: string }[] = [
  { value: 'sticker', label: 'Sticker' },
  { value: 'gif', label: 'GIF' },
  { value: 'image', label: 'Bild' },
];

const GALLERY_LABEL: Record<ShareFormat, string> = { sticker: 'Sticker', gif: 'GIF', image: 'Bild' };

interface ShareStickerSheetProps {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  sticker: StickerItemInfo;
  format: ShareFormat;
  onChangeFormat: (f: ShareFormat) => void;
  target: ShareTarget;
  onChangeTarget: (t: ShareTarget) => void;
  /** Installed direct targets; the others are shown dimmed and fall back to the share sheet. */
  installed: ShareTarget[];
  busy: boolean;
  onShare: () => void;
  onSaveToGallery: () => void;
  onCopyToPack: (packId: string, name: string) => void;
}

/** "Sticker teilen": format, target, save to gallery, copy into another pack. */
export const ShareStickerSheet: React.FC<ShareStickerSheetProps> = (props) => {
  const { pack, sticker, format, target, installed, busy } = props;
  const { colors } = useTheme();
  const [picking, setPicking] = useState(false);
  const others = props.packs.filter(
    (p) =>
      p.identifier !== pack.identifier &&
      p.animated === pack.animated &&
      p.realStickerCount < MAX_STICKERS_PER_PACK
  );

  const targets: { value: ShareTarget; label: string; icon: React.ReactNode }[] = [
    { value: 'whatsapp', label: 'WhatsApp', icon: <WhatsappLogo size={24} color={colors.textPrimary} /> },
    { value: 'telegram', label: 'Telegram', icon: <TelegramLogo size={24} color={colors.textPrimary} /> },
    { value: 'more', label: 'Mehr', icon: <DotsThree size={24} color={colors.textPrimary} weight="bold" /> },
  ];

  const row = (icon: React.ReactNode, title: string, sub: string, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { backgroundColor: colors.segment, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.card }]}>{icon}</View>
      <View style={styles.grow}>
        <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.small, { color: colors.textSecondary }]}>{sub}</Text>
      </View>
      <CaretRight size={18} color={colors.textSecondary} />
    </Pressable>
  );

  return (
    <BottomSheet style={styles.frame}>
      <ScrollView contentContainerStyle={styles.sheet} bounces={false}>
        <View style={styles.head}>
          <View style={[styles.thumb, { backgroundColor: colors.thumb }]}>
            <Image source={{ uri: sticker.fileUri }} style={styles.thumbImg} />
          </View>
          <View style={styles.grow}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Sticker teilen</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              {pack.animated ? 'Animiert' : 'Statisch'} · {formatKb(sticker.sizeBytes)} KB
            </Text>
          </View>
        </View>

        <Text style={[sharedStyles.sectionLabel, { color: colors.textSecondary }]}>FORMAT</Text>
        <SegmentedTabs options={FORMATS} value={format} onChange={props.onChangeFormat} height={36} />
        <Text style={[sharedStyles.hint, { color: colors.textSecondary }]}>
          Sticker landet in WhatsApp direkt als Sticker. GIF bleibt in jeder App animiert, Bild ist das
          erste Frame.
        </Text>

        <Text style={[sharedStyles.sectionLabel, { color: colors.textSecondary }]}>SENDEN AN</Text>
        <View style={styles.targets}>
          {targets.map((t) => {
            const on = t.value === target;
            const available = t.value === 'more' || installed.includes(t.value);
            return (
              <Pressable
                key={t.value}
                onPress={() => props.onChangeTarget(t.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[
                  styles.target,
                  { backgroundColor: colors.segment, borderColor: on ? colors.accent : 'transparent' },
                  !available && styles.dim,
                ]}
              >
                {t.icon}
                <Text style={[styles.small, { color: colors.textPrimary }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {row(
          <DownloadSimple size={20} color={colors.textPrimary} />,
          'In Galerie sichern',
          `Als ${GALLERY_LABEL[format]} im Ordner „Instant-Sticker“`,
          props.onSaveToGallery
        )}
        {others.length > 0 &&
          row(
            <Stack size={20} color={colors.textPrimary} />,
            'In anderes Pack',
            `Bleibt auch in ${pack.name}`,
            () => setPicking((v) => !v)
          )}
        {picking && (
          <View style={styles.chips}>
            {others.map((p) => (
              <Chip
                key={p.identifier}
                label={p.name}
                onPress={() => props.onCopyToPack(p.identifier, p.name)}
              />
            ))}
          </View>
        )}

        <Button label="Teilen" onPress={props.onShare} loading={busy} disabled={busy} />
      </ScrollView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  frame: { maxHeight: '92%' },
  sheet: { gap: Space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  thumb: { width: 56, height: 56, borderRadius: Radii.md, padding: Space.xs },
  thumbImg: { width: '100%', height: '100%' },
  grow: { flex: 1, gap: 2 },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  targets: { flexDirection: 'row', gap: Space.sm },
  target: {
    flex: 1,
    alignItems: 'center',
    gap: Space.xs,
    paddingVertical: Space.md,
    borderRadius: Radii.lg,
    borderWidth: 2,
  },
  dim: { opacity: 0.45 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radii.xl,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  small: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
});
