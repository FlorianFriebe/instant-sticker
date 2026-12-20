/** Pack previews, counts and WhatsApp status for list and grid cards. */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowsClockwise, CheckCircle, DotsThreeVertical } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { PressableScale } from '../../motion';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { PACK_MAX, packFill, packSubline } from './format';
import { stickerStillUri } from './stickerUri';

const REFRESH_SIZE = 40;
const MORE_W = 28;
/** Height of the shared preview surface in the phone list. */
const ROW_PREVIEW_H = 76;
/** "B2": a thick bar with the count in white inside the orange part (list, grid and info column alike). */
const BAR_THICK = 16;

interface PackCardProps {
  pack: StickerPackInfo;
  onPress: () => void;
  /** The ⋮ button: pack menu (rename, share, update, delete). */
  onMenu: () => void;
  /** Adds or refreshes the pack in WhatsApp without opening it. */
  onUpdate: () => void;
  onActionPressIn?: () => void;
  /** Several packs are being selected: a tap selects, the card shows a check instead of its buttons. */
  selecting?: boolean;
  selected?: boolean;
  /**
   * "row": phone list, preview on the left and refresh above ⋮ on the right.
   * "side": compact tablet list. "tall": grid, with the preview above the name.
   */
  variant?: 'row' | 'side' | 'tall';
  /** The pack open beside the list (tablet across): orange ring. */
  current?: boolean;
}

/** Show up to three real stickers on a shared, quiet surface. */
function PackPreview({ stickers, style }: { stickers: StickerItemInfo[]; style: object }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.preview, { backgroundColor: colors.segment }, style]}>
      {stickers.map((sticker) => (
        <Image key={sticker.fileName} source={{ uri: stickerStillUri(sticker) }}
          style={styles.previewImg} resizeMode="contain" />
      ))}
    </View>
  );
}

/** How full the pack is: one thick bar with the count always inside the orange part. */
export function FillBar({ count }: { count: number }) {
  const { colors } = useTheme();
  const f = packFill(count);
  return (
    <View style={[styles.track, { backgroundColor: colors.segment }]}>
      {/* At least as wide as the share, but never narrower than its own count ("2/30", also with large fonts). */}
      <View style={[styles.trackFill, { minWidth: `${f.share * 100}%`, backgroundColor: colors.accent }]}>
        <Text style={[styles.fillInside, { color: colors.accentOn }]} numberOfLines={1}>
          {f.label}
        </Text>
      </View>
    </View>
  );
}

/** One pack: preview, name, kind and WhatsApp state, count, refresh and ⋮; dashed edge while not in WhatsApp. */
export const PackCard: React.FC<PackCardProps> = ({
  pack,
  onPress,
  onMenu,
  onUpdate,
  onActionPressIn,
  selecting = false,
  selected = false,
  variant = 'row',
  current = false,
}) => {
  const { colors } = useTheme();
  const previews = pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 3);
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
    <PressableScale
      onPressIn={onActionPressIn}
      onPress={onUpdate}
      hitSlop={Space.xs}
      accessibilityRole="button"
      accessibilityLabel={
        pack.addedToWhatsApp ? `${pack.name} in WhatsApp aktualisieren` : `${pack.name} in WhatsApp aktivieren`
      }
      style={[styles.refresh, { backgroundColor: colors.accentSurface }]}
    >
      <ArrowsClockwise size={20} color={colors.accent} weight="bold" />
    </PressableScale>
  );
  const more = (
    <PressableScale
      onPressIn={onActionPressIn}
      onPress={onMenu}
      hitSlop={Space.xs}
      accessibilityRole="button"
      accessibilityLabel={`Einstellungen für ${pack.name}`}
      style={[styles.more, { backgroundColor: 'transparent' }]}
    >
      <DotsThreeVertical size={22} color={colors.textSecondary} weight="bold" />
    </PressableScale>
  );
  const name = (
    <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
      {pack.name}
    </Text>
  );

  const details = (
    <>
      <Text style={[styles.sub, { color: colors.textPrimary }]}>
        {pack.realStickerCount} von {PACK_MAX} Stickern
      </Text>
      <Text style={[styles.sub, { color: colors.textSecondary }]}>
        {packSubline(pack.animated, pack.addedToWhatsApp)}
      </Text>
    </>
  );

  return (
    <PressableScale
      onPress={onPress}
      pressedScale={Motion.pressScaleDeep}
      accessibilityRole="button"
      accessibilityLabel={selecting ? `Pack ${pack.name} auswählen` : `Pack ${pack.name} öffnen`}
      accessibilityValue={selecting ? undefined : {
        text: `${pack.realStickerCount} von ${PACK_MAX} Stickern. ${packSubline(pack.animated, pack.addedToWhatsApp)}`,
      }}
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
          <PackPreview stickers={previews} style={styles.previewTall} />
          <View style={styles.tallName}>
            <View style={styles.titleCol}>{name}</View>
            {selecting ? check : more}
          </View>
          {details}
        </>
      ) : (
        <View style={styles.row}>
          <PackPreview stickers={previews} style={variant === 'side' ? styles.previewSide : styles.previewRowBox} />
          <View style={styles.titleCol}>
            {name}
            {details}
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
  preview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Space.xxs, padding: Space.xs, borderRadius: Radii.md, overflow: 'hidden' },
  previewRowBox: { width: ROW_PREVIEW_H * 1.5, height: ROW_PREVIEW_H, alignSelf: 'center' },
  previewSide: { width: 78, height: 78, alignSelf: 'center' },
  previewTall: { width: '100%', aspectRatio: 2 },
  previewImg: { flex: 1, maxWidth: '60%', height: '100%' },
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
  track: { height: BAR_THICK, borderRadius: Radii.pill, overflow: 'hidden' },
  trackFill: {
    height: BAR_THICK,
    alignSelf: 'flex-start',
    borderRadius: Radii.pill,
    justifyContent: 'center',
    paddingHorizontal: Space.xs + 2,
  },
  fillInside: { fontFamily: Fonts.bold, fontSize: FontSize.xs },
});
