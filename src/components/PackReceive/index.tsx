import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { DownloadSimple, X } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Colors, Fonts, FontSize, GridLayout, gridTileRadius, Radii, Space } from '../../theme';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { IncomingPackInfo } from '../../types';
import { formatMb } from '../PacksTab/format';
import { Button, buttonsColumn, contentColumn, GlassButton, StickerTile } from '../ui';
import { STATUS_BAR_INSET } from '../PacksTab/sharedStyles';
import { PageModal } from '../ui/PageModal';
import { SettingsSwitch } from '../Settings/SettingsSection';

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
  const tile = gridW > 0 ? (gridW - GridLayout.gap * (COLS - 1)) / COLS : 0;
  const tileRadius = gridTileRadius(COLS);
  const shown = showAll ? pack.previewUris : pack.previewUris.slice(0, PREVIEW_COUNT);
  const more = pack.previewUris.length - shown.length;

  return (
    <PageModal visible onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.bg }]}>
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
              <Text style={[styles.badge, { color: colors.accentText }]}>Geteiltes Pack</Text>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{pack.name}</Text>
              <Text style={[styles.meta, { color: colors.textSecondary }]}>
                {pack.stickerCount} Sticker · {pack.animated ? 'animiert' : 'statisch'} · {formatMb(pack.totalBytes)} MB
              </Text>
            </View>
            <View
              style={[styles.grid, { backgroundColor: colors.card }]}
              onLayout={(e) => setGridW(e.nativeEvent.layout.width - Space.md * 2)}
            >
              {shown.map((uri) => (
                <StickerTile key={uri} uri={uri} size={tile} radius={tileRadius} />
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
              <SettingsSwitch
                accessibilityLabel="Danach direkt zu WhatsApp hinzufügen"
                value={addToWhatsApp}
                onChange={setAddToWhatsApp}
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
        </SafeAreaView>
      </SafeAreaProvider>
    </PageModal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    ...contentColumn,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.xl,
    paddingBottom: Space.md,
    flexDirection: 'row',
  },
  content: { ...contentColumn, paddingHorizontal: Space.lg, paddingBottom: Space.lg },
  hero: { alignItems: 'center', gap: Space.sm + 2, paddingHorizontal: Space.sm },
  cover: {
    width: 110,
    height: 110,
    borderRadius: Radii.card,
    padding: Space.sm + 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.sm,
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
    gap: GridLayout.gap,
  },
  more: { marginTop: Space.sm + 2, textAlign: 'center', fontFamily: Fonts.regular, fontSize: FontSize.body },
  footer: { ...buttonsColumn, paddingHorizontal: Space.lg, paddingBottom: Space.xl + 4, gap: Space.sm + 2 },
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
