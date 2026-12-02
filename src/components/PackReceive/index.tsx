import React, { useState } from 'react';
import { Image, Modal, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { DownloadSimple, X } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Brand, Colors, Fonts, FontSize, Radii, Space } from '../../theme';
import type { IncomingPackInfo } from '../../types';
import { formatMb } from '../PacksTab/format';
import { Button, GlassButton } from '../ui';
import { STATUS_BAR_INSET } from '../PacksTab/sharedStyles';

const PREVIEW_COUNT = 8;
const COLS = 4;

interface PackReceiveProps {
  pack: IncomingPackInfo;
  busy: boolean;
  onAccept: (addToWhatsApp: boolean) => void;
  onClose: () => void;
}

/** "Pack empfangen": preview of a received pack file with "Pack übernehmen". */
export const PackReceive: React.FC<PackReceiveProps> = ({ pack, busy, onAccept, onClose }) => {
  const { colors } = useTheme();
  const [addToWhatsApp, setAddToWhatsApp] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [gridW, setGridW] = useState(0);
  const tile = gridW > 0 ? (gridW - Space.sm * (COLS - 1)) / COLS : 0;
  const shown = showAll ? pack.previewUris : pack.previewUris.slice(0, PREVIEW_COUNT);
  const more = pack.previewUris.length - shown.length;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.bg }]}>
        <View style={styles.header}>
          <GlassButton
            icon={<X size={20} color={colors.textPrimary} weight="bold" />}
            onPress={onClose}
            accessibilityLabel="Schließen"
            size={44}
          />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <View style={[styles.cover, { backgroundColor: colors.card }]}>
              {pack.previewUris.slice(0, 4).map((uri) => (
                <Image key={uri} source={{ uri }} style={styles.coverImg} />
              ))}
            </View>
            <Text style={[styles.badge, { color: colors.accent }]}>Geteiltes Pack</Text>
            <Text style={[styles.title, { color: colors.textPrimary }]}>{pack.name}</Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              {pack.stickerCount} Sticker · {pack.animated ? 'animiert' : 'statisch'} · {formatMb(pack.totalBytes)} MB
            </Text>
          </View>
          <View
            style={[styles.grid, { backgroundColor: colors.card }]}
            onLayout={(e) => setGridW(e.nativeEvent.layout.width - Space.md * 2)}
          >
            {shown.map((uri) => (
              <View key={uri} style={[styles.tile, { width: tile, height: tile, backgroundColor: colors.thumb }]}>
                <Image source={{ uri }} style={styles.tileImg} />
              </View>
            ))}
          </View>
          {more > 0 && (
            <Text style={[styles.more, { color: colors.textSecondary }]}>+ {more} weitere</Text>
          )}
        </ScrollView>
        <View style={styles.footer}>
          <View style={[styles.toggle, { backgroundColor: colors.card }]}>
            <Text style={[styles.toggleText, { color: colors.textPrimary }]}>
              Danach direkt zu WhatsApp hinzufügen
            </Text>
            <Switch
              value={addToWhatsApp}
              onValueChange={setAddToWhatsApp}
              trackColor={{ false: colors.segment, true: colors.accent }}
              thumbColor={Brand.white}
            />
          </View>
          <Button
            label="Pack übernehmen"
            icon={<DownloadSimple size={20} color={colors.accentOn} weight="bold" />}
            onPress={() => onAccept(addToWhatsApp)}
            loading={busy}
            disabled={busy}
          />
          {!showAll && more > 0 && (
            <Button label="Nur ansehen" variant="text" onPress={() => setShowAll(true)} />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.xl,
    paddingBottom: Space.md,
    flexDirection: 'row',
  },
  content: { paddingHorizontal: Space.lg, paddingBottom: Space.lg },
  hero: { alignItems: 'center', gap: Space.sm + 2, paddingHorizontal: Space.sm },
  cover: {
    width: 110,
    height: 110,
    borderRadius: Radii.card,
    padding: Space.sm + 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    elevation: 6,
  },
  coverImg: { width: 42, height: 42, borderRadius: Radii.md },
  badge: {
    marginTop: Space.sm,
    paddingVertical: Space.xs,
    paddingHorizontal: Space.sm + 2,
    borderRadius: Radii.sm + 2,
    backgroundColor: Colors.accentSurface,
    overflow: 'hidden',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.headline, textAlign: 'center' },
  meta: { fontFamily: Fonts.regular, fontSize: FontSize.md },
  grid: {
    marginTop: Space.xl - 4,
    padding: Space.md,
    borderRadius: Radii.card,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
  },
  tile: { borderRadius: Radii.lg, overflow: 'hidden' },
  tileImg: { width: '100%', height: '100%' },
  more: { marginTop: Space.sm + 2, textAlign: 'center', fontFamily: Fonts.regular, fontSize: FontSize.body },
  footer: { paddingHorizontal: Space.lg, paddingBottom: Space.xl + 4, gap: Space.sm + 2 },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.md,
    paddingHorizontal: Space.md + 2,
    borderRadius: Radii.xl,
  },
  toggleText: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
