import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowsClockwise, CheckCircle, DotsThreeVertical } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { PressableScale } from '../../motion';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { StatusPill } from './StatusPill';

/** WhatsApp allows at most 30 stickers per pack. */
const MAX_STICKERS = 30;
const REFRESH_SIZE = 40;
const MORE_W = 28;

interface PackCardProps {
  pack: StickerPackInfo;
  onPress: () => void;
  /** The ⋮ button: pack menu (rename, share, update, delete). */
  onMenu: () => void;
  /** Adds or refreshes the pack in WhatsApp without opening it. */
  onUpdate: () => void;
  /** Several packs are being selected: a tap selects, the card shows a check instead of its buttons. */
  selecting?: boolean;
  selected?: boolean;
  /**
   * "row": phone list with a 2×2 preview. "side": tablet list beside the open pack, 3×3 preview.
   * "tall": tablet overview grid, a large 3×3 preview above the name.
   */
  variant?: 'row' | 'side' | 'tall';
  /** The pack open beside the list (tablet across): orange ring. */
  current?: boolean;
}

/** Preview of the first stickers: `size` × `size` squares filling the given box. */
function PreviewGrid({ stickers, size, style }: { stickers: StickerItemInfo[]; size: 2 | 3; style: object }) {
  const { colors } = useTheme();
  const rows = Array.from({ length: size }, (_, r) => r);
  return (
    <View style={[styles.previewGrid, style]}>
      {rows.map((r) => (
        <View key={r} style={styles.previewRow}>
          {rows.map((c) => {
            const st = stickers[r * size + c];
            return (
              <View key={c} style={[styles.previewCell, { backgroundColor: colors.segment }]}>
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
      ))}
    </View>
  );
}

/** One pack in the list: preview, name, type and count, refresh button, fill bar and WhatsApp status. */
export const PackCard: React.FC<PackCardProps> = ({
  pack,
  onPress,
  onMenu,
  onUpdate,
  selecting = false,
  selected = false,
  variant = 'row',
  current = false,
}) => {
  const { colors } = useTheme();
  const grid = variant === 'row' ? 2 : 3;
  const previews = pack.stickers.filter((s) => !s.isPlaceholder).slice(0, grid * grid);
  const fill = Math.min(1, pack.realStickerCount / MAX_STICKERS);

  return (
    <PressableScale
      onPress={onPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole="button"
      accessibilityLabel={selecting ? `Pack ${pack.name} auswählen` : `Pack ${pack.name} öffnen`}
      accessibilityHint={selecting ? undefined : 'Lange drücken zum Auswählen, weiterziehen wählt weitere Packs'}
      accessibilityState={selecting ? { selected } : undefined}
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: selected || current ? colors.accent : 'transparent' },
      ]}
    >
      {variant === 'tall' && <PreviewGrid stickers={previews} size={3} style={styles.previewTall} />}
      <View style={styles.headerRow}>
        {variant !== 'tall' && (
          <PreviewGrid
            stickers={previews}
            size={grid}
            style={variant === 'side' ? styles.previewSide : styles.previewSmall}
          />
        )}
        <View style={styles.titleCol}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {pack.name}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {pack.animated ? 'Animiert' : 'Statisch'} · {pack.realStickerCount} von {MAX_STICKERS}
          </Text>
        </View>
        {selecting ? (
          <View style={styles.check} accessibilityElementsHidden>
            {selected ? (
              <CheckCircle size={28} color={colors.accent} weight="fill" />
            ) : (
              <View style={[styles.ring, { borderColor: colors.textSecondary }]} />
            )}
          </View>
        ) : (
          <>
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
              onPress={onMenu}
              hitSlop={Space.xs}
              accessibilityRole="button"
              accessibilityLabel={`Einstellungen für ${pack.name}`}
              style={({ pressed }) => [styles.more, { backgroundColor: pressed ? colors.segment : 'transparent' }]}
            >
              <DotsThreeVertical size={22} color={colors.textSecondary} weight="bold" />
            </Pressable>
          </>
        )}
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
    borderWidth: 2,
    gap: Space.sm + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  previewGrid: { gap: Space.xxs },
  previewSmall: { width: 52, height: 52 },
  previewSide: { width: 78, height: 78 },
  previewTall: { width: '100%', aspectRatio: 1, gap: Space.xs },
  previewRow: { flex: 1, flexDirection: 'row', gap: Space.xxs },
  previewCell: {
    flex: 1,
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
  check: {
    width: REFRESH_SIZE,
    height: REFRESH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { width: 24, height: 24, borderRadius: Radii.pill, borderWidth: 2 },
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
