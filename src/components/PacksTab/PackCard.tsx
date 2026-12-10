import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowsClockwise, CheckCircle, DotsThreeVertical } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { PressableScale } from '../../motion';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { packFill, packSubline } from './format';

const REFRESH_SIZE = 40;
const MORE_W = 28;
/** Phone list: the 3 × 2 preview runs down to the card's bottom edge. */
const ROW_PREVIEW_H = 76;
/** "B2": a thick bar with the count in white inside the orange part. */
const BAR_THICK = 16;
const BAR_THIN = 6;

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
   * "row": phone list, 3 × 2 preview, thick fill bar, refresh above ⋮ on the right.
   * "side": tablet list beside the open pack, 3 × 3 preview. "tall": grid, a square 3 × 3 mosaic above the name.
   */
  variant?: 'row' | 'side' | 'tall';
  /** The pack open beside the list (tablet across): orange ring. */
  current?: boolean;
}

/** Preview of the first stickers: `cols` × `rows` squares filling the given box. */
function PreviewGrid({ stickers, cols, rows, style }: { stickers: StickerItemInfo[]; cols: number; rows: number; style: object }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.previewGrid, style]}>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={styles.previewRow}>
          {Array.from({ length: cols }, (_, c) => {
            const st = stickers[r * cols + c];
            return (
              <View key={c} style={[styles.previewCell, { backgroundColor: colors.segment }]}>
                {st && (
                  <Image source={{ uri: `${st.fileUri}?v=${st.createdAt}` }} style={styles.previewImg} resizeMode="contain" />
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** How full the pack is: thick with the count inside (list), or thin with the count beside it (grid). */
export function FillBar({ count, thick }: { count: number; thick: boolean }) {
  const { colors } = useTheme();
  const f = packFill(count);
  const height = thick ? BAR_THICK : BAR_THIN;
  const inside = thick && f.inside;
  return (
    <View style={styles.fillRow}>
      <View style={[styles.track, { height, backgroundColor: colors.segment }]}>
        <View style={[styles.trackFill, { width: `${f.share * 100}%`, height, backgroundColor: colors.accent }]}>
          {inside ? <Text style={[styles.fillInside, { color: colors.accentOn }]}>{f.label}</Text> : null}
        </View>
      </View>
      {inside ? null : <Text style={[styles.fillBeside, { color: colors.textSecondary }]}>{f.label}</Text>}
    </View>
  );
}

/** One pack: preview, name, kind and WhatsApp state, fill bar, refresh and ⋮; dashed edge while not in WhatsApp. */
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
  const previews = pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 9);
  const notInWhatsApp = !pack.addedToWhatsApp;
  const ringed = selected || current;

  const check = (
    <View style={styles.check} accessibilityElementsHidden>
      {selected ? (
        <CheckCircle size={28} color={colors.accent} weight="fill" />
      ) : (
        <View style={[styles.ring, { borderColor: colors.textSecondary }]} />
      )}
    </View>
  );
  const refresh = (
    <Pressable
      onPress={onUpdate}
      hitSlop={Space.xs}
      accessibilityRole="button"
      accessibilityLabel={
        pack.addedToWhatsApp ? `${pack.name} in WhatsApp aktualisieren` : `${pack.name} in WhatsApp aktivieren`
      }
      style={({ pressed }) => [styles.refresh, { backgroundColor: colors.accentSurface, opacity: pressed ? 0.7 : 1 }]}
    >
      <ArrowsClockwise size={20} color={colors.accent} weight="bold" />
    </Pressable>
  );
  const more = (
    <Pressable
      onPress={onMenu}
      hitSlop={Space.xs}
      accessibilityRole="button"
      accessibilityLabel={`Einstellungen für ${pack.name}`}
      style={({ pressed }) => [styles.more, { backgroundColor: pressed ? colors.segment : 'transparent' }]}
    >
      <DotsThreeVertical size={22} color={colors.textSecondary} weight="bold" />
    </Pressable>
  );
  const name = (
    <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
      {pack.name}
    </Text>
  );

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
        variant === 'tall' && styles.cardTall,
        {
          backgroundColor: colors.card,
          borderColor: ringed ? colors.accent : notInWhatsApp ? colors.handle : 'transparent',
          borderStyle: !ringed && notInWhatsApp ? 'dashed' : 'solid',
        },
      ]}
    >
      {variant === 'tall' ? (
        <>
          <PreviewGrid
            stickers={previews}
            cols={3}
            rows={3}
            style={[styles.previewTall, { backgroundColor: colors.segment }]}
          />
          <View style={styles.tallName}>
            <View style={styles.titleCol}>{name}</View>
            {selecting ? check : more}
          </View>
          <FillBar count={pack.realStickerCount} thick={false} />
        </>
      ) : (
        <View style={styles.row}>
          <PreviewGrid
            stickers={previews}
            cols={3}
            rows={variant === 'side' ? 3 : 2}
            style={variant === 'side' ? styles.previewSide : styles.previewRowBox}
          />
          <View style={styles.titleCol}>
            {name}
            <Text style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={2}>
              {packSubline(pack.animated, pack.addedToWhatsApp)}
            </Text>
            <FillBar count={pack.realStickerCount} thick={variant === 'row'} />
          </View>
          {/* Fixed places: refresh always on top, ⋮ always below it. */}
          <View style={styles.actions}>{selecting ? check : <>{refresh}{more}</>}</View>
        </View>
      )}
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: Space.sm,
    borderRadius: Radii.card,
    borderWidth: 2,
  },
  cardTall: { gap: Space.sm, padding: Space.sm },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: Space.md },
  previewGrid: { gap: Space.xxs },
  previewRowBox: { width: (ROW_PREVIEW_H / 2) * 3, height: ROW_PREVIEW_H },
  previewSide: { width: 78, height: 78 },
  previewTall: { width: '100%', aspectRatio: 1, gap: Space.xs, padding: Space.xs, borderRadius: Radii.lg },
  previewRow: { flex: 1, flexDirection: 'row', gap: Space.xxs },
  previewCell: { flex: 1, borderRadius: Radii.sm, overflow: 'hidden' },
  previewImg: { width: '100%', height: '100%' },
  titleCol: { flex: 1, minWidth: 0, gap: Space.xs, justifyContent: 'center' },
  tallName: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  name: { fontFamily: Fonts.semibold, fontSize: FontSize.xl },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  actions: { justifyContent: 'space-between', alignItems: 'center' },
  refresh: {
    width: REFRESH_SIZE,
    height: REFRESH_SIZE,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: {
    width: MORE_W,
    height: REFRESH_SIZE * 0.8,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: { width: REFRESH_SIZE, height: REFRESH_SIZE, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 24, height: 24, borderRadius: Radii.pill, borderWidth: 2 },
  fillRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  track: { flex: 1, borderRadius: Radii.pill, overflow: 'hidden' },
  trackFill: { borderRadius: Radii.pill, justifyContent: 'center', paddingHorizontal: Space.xs + 2 },
  fillInside: { fontFamily: Fonts.bold, fontSize: FontSize.xs },
  fillBeside: { fontFamily: Fonts.medium, fontSize: FontSize.xs },
});
