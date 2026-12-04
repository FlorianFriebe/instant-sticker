import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowsClockwise, DotsThreeVertical } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { PressableScale } from '../../motion';
import type { StickerPackInfo } from '../../types';
import { StatusPill } from './StatusPill';

/** WhatsApp allows at most 30 stickers per pack. */
const MAX_STICKERS = 30;
const REFRESH_SIZE = 40;
const MORE_W = 28;

interface PackCardProps {
  pack: StickerPackInfo;
  onPress: () => void;
  /** Opens the pack menu (rename, share, update, delete): long press or the ⋮ button. */
  onLongPress: () => void;
  /** Adds or refreshes the pack in WhatsApp without opening it. */
  onUpdate: () => void;
}

/** One pack in the list: 2×2 preview, name, type and count, refresh button, fill bar and WhatsApp status. */
export const PackCard: React.FC<PackCardProps> = ({ pack, onPress, onLongPress, onUpdate }) => {
  const { colors } = useTheme();
  const previews = pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 4);
  const fill = Math.min(1, pack.realStickerCount / MAX_STICKERS);

  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole="button"
      accessibilityLabel={`Pack ${pack.name} öffnen`}
      accessibilityHint="Lange drücken für Umbenennen, Teilen und Löschen"
      style={[styles.card, { backgroundColor: colors.card }]}
    >
      <View style={styles.headerRow}>
        <View style={styles.previewGrid}>
          {[0, 1, 2, 3].map((i) => {
            const st = previews[i];
            return (
              <View key={i} style={[styles.previewCell, { backgroundColor: colors.segment }]}>
                {st && (
                  <Image
                    source={{ uri: `${st.fileUri}?v=${st.createdAt}` }}
                    style={styles.previewImg}
                    resizeMode="contain"
                  />
                )}
              </View>
            );
          })}
        </View>
        <View style={styles.titleCol}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {pack.name}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {pack.animated ? 'Animiert' : 'Statisch'} · {pack.realStickerCount} von {MAX_STICKERS}
          </Text>
        </View>
        <Pressable
          onPress={onUpdate}
          hitSlop={Space.xs}
          accessibilityRole="button"
          accessibilityLabel={
            pack.addedToWhatsApp ? `${pack.name} in WhatsApp aktualisieren` : `${pack.name} in WhatsApp aktivieren`
          }
          style={({ pressed }) => [
            styles.refresh,
            { backgroundColor: colors.accentSurface, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <ArrowsClockwise size={20} color={colors.accent} weight="bold" />
        </Pressable>
        <Pressable
          onPress={onLongPress}
          hitSlop={Space.xs}
          accessibilityRole="button"
          accessibilityLabel={`Einstellungen für ${pack.name}`}
          style={({ pressed }) => [styles.more, { backgroundColor: pressed ? colors.segment : 'transparent' }]}
        >
          <DotsThreeVertical size={22} color={colors.textSecondary} weight="bold" />
        </Pressable>
      </View>

      <View style={styles.footerRow}>
        <View style={[styles.track, { backgroundColor: colors.segment }]}>
          <View
            style={[
              styles.trackFill,
              {
                width: `${fill * 100}%`,
                backgroundColor: pack.addedToWhatsApp ? colors.accent : colors.textSecondary,
              },
            ]}
          />
        </View>
        <StatusPill active={pack.addedToWhatsApp} activeLabel="Aktiv" pendingLabel="Ausstehend" />
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Space.md,
    borderRadius: Radii.card,
    gap: Space.sm + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  previewGrid: {
    width: 52,
    height: 52,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.xxs,
  },
  previewCell: {
    width: 24.5,
    height: 24.5,
    borderRadius: Radii.sm,
    overflow: 'hidden',
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: Space.xs,
  },
  name: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xl,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
  },
  refresh: {
    width: REFRESH_SIZE,
    height: REFRESH_SIZE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: {
    width: MORE_W,
    height: REFRESH_SIZE,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  track: {
    flex: 1,
    height: 5,
    borderRadius: Radii.xs,
    overflow: 'hidden',
  },
  trackFill: {
    height: 5,
    borderRadius: Radii.xs,
  },
});
