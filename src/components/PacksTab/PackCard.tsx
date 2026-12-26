import React, { useRef } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { usePackChanges } from '../../app/waSynced';
import { packWhatsApp } from '../../app/waSyncedMath';
import { LabelText, Text } from '../ui/Text';
import { ArrowsClockwise, DotsThreeVertical } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { PressableScale, quickGlide, SelectionCheck } from '../../motion';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { packFill, packSubline } from './format';
import { stickerStillUri } from './stickerUri';

const REFRESH_SIZE = 40;
const MORE_W = 28;
/** Phone list: the 3 × 2 preview runs down to the card's bottom edge. */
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
   * "row": phone list, 3 × 2 preview, fill bar, refresh above ⋮ on the right.
   * "side": tablet list beside the open pack, 3 × 3 preview. "tall": grid, a square 3 × 3 mosaic above the name.
   */
  variant?: 'row' | 'side' | 'tall';
  /** The pack open beside the list (tablet across): orange ring. */
  current?: boolean;
}

/** Preview of the first stickers as calm still frames: `cols` × `rows` squares filling the given box. */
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
                {st && <Image source={{ uri: stickerStillUri(st) }} style={styles.previewImg} resizeMode="contain" />}
              </View>
            );
          })}
        </View>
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

/** One pack: preview, name, kind and WhatsApp state, fill bar, refresh and ⋮; dashed edge while not in WhatsApp. */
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
  const reduceMotion = useReducedMotion();
  const spin = useSharedValue(0);
  const spinTarget = useRef(0);
  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.get()}deg` }],
  }));
  const handleUpdate = () => {
    if (!reduceMotion) {
      spinTarget.current += 360;
      spin.set(quickGlide(spinTarget.current));
    }
    onUpdate();
  };
  const previews = pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 9);
  const notInWhatsApp = !pack.addedToWhatsApp;
  const empty = pack.realStickerCount === 0;
  const whatsApp = packWhatsApp(pack.addedToWhatsApp, pack.realStickerCount, usePackChanges(pack));
  const ringed = selected || current;

  const check = (
    <View style={styles.check} accessibilityElementsHidden>
      <SelectionCheck selected={selected} size={28} />
    </View>
  );
  const refresh = (
    <PressableScale
      onPressIn={onActionPressIn}
      onPress={handleUpdate}
      disabled={empty}
      hitSlop={Space.xs}
      accessibilityRole="button"
      accessibilityLabel={
        pack.addedToWhatsApp ? `${pack.name} in WhatsApp aktualisieren` : `${pack.name} in WhatsApp aktivieren`
      }
      accessibilityState={{ disabled: empty }}
      // Orange only while something is missing in WhatsApp; grey = up to date, faded = nothing to send yet.
      style={[
        styles.refresh,
        { backgroundColor: whatsApp.pending ? colors.accentSurface : colors.segment },
        empty && styles.nothingToSend,
      ]}
    >
      <Animated.View style={spinStyle}>
        <ArrowsClockwise size={20} color={whatsApp.pending ? colors.accent : colors.textSecondary} weight="bold" />
      </Animated.View>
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
  const sub = (lines: number) => (
    <LabelText style={[styles.sub, { color: colors.textSecondary }]} numberOfLines={lines}>
      {packSubline(pack.animated, whatsApp.label)}
    </LabelText>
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
            <View style={styles.titleCol}>{name}{sub(1)}</View>
            {selecting ? check : more}
          </View>
          <FillBar count={pack.realStickerCount} />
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
            {sub(3)}
            <FillBar count={pack.realStickerCount} />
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
  nothingToSend: { opacity: 0.4 },
  more: {
    width: MORE_W,
    height: REFRESH_SIZE * 0.8,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: { width: REFRESH_SIZE, height: REFRESH_SIZE, alignItems: 'center', justifyContent: 'center' },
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
