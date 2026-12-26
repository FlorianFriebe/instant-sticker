import React from 'react';
import { Image, StyleSheet, View, type AccessibilityActionEvent, type AccessibilityActionInfo } from 'react-native';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, DarkColors, GridLayout, Motion, Radii, Space, TileLayout } from '../../theme';

import { SpeakerHigh } from '../../icons';

interface StickerTileProps {
  hasSound?: boolean;
  uri: string;
  size: number;
  /** Corner radius from `gridTileRadius(columns)` (defaults to GridLayout.radius). */
  radius?: number;
  selected?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Defaults to "Sticker" / "Sticker mit Ton". */
  accessibilityLabel?: string;
  /** TalkBack menu of the tile, e.g. "Nach vorne" in a pack. */
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
  /** Drawn on top, e.g. the round check mark of the selection mode. */
  children?: React.ReactNode;
}

/**
 * A sticker as a square tile (pack detail, pack edit, received pack). The
 * sticker fills the tile; the ring lies inside, over the sticker's edge, so
 * selecting never changes the tile's size: thin in the tile colour, wider and
 * orange when selected. See docs/Design-Regeln.md.
 */
export const StickerTile = React.memo(function StickerTile({
  uri,
  size,
  radius = GridLayout.radius,
  selected = false,
  hasSound = false,
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityActions,
  onAccessibilityAction,
  children,
}: StickerTileProps) {
  const { colors } = useTheme();
  const ring = (
    <View
      pointerEvents="none"
      style={[
        styles.ring,
        { borderRadius: radius },
        selected
          ? { borderColor: colors.accent, borderWidth: TileLayout.ringSelected }
          : { borderColor: colors.card, borderWidth: TileLayout.ring },
      ]}
    />
  );
  const body = (
    <>
      <Image source={{ uri }} style={styles.img} resizeMode="cover" />
      {ring}
      {children}
      {hasSound && (
        <View pointerEvents="none" style={styles.sound}>
          <SpeakerHigh size={12} color={Brand.white} weight="fill" />
        </View>
      )}
    </>
  );
  const tileStyle = [styles.tile, { width: size, height: size, borderRadius: radius, backgroundColor: colors.thumb }];
  if (!onPress && !onLongPress) return <View style={tileStyle}>{body}</View>;
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? (hasSound ? 'Sticker mit Ton' : 'Sticker')}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      pressedScale={Motion.pressScaleDeep}
      style={tileStyle}
    >
      {body}
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  tile: { borderRadius: GridLayout.radius, overflow: 'hidden' },
  sound: { position: 'absolute', top: Space.xs, right: Space.xs, width: 20, height: 20,
    borderRadius: Radii.pill, backgroundColor: DarkColors.glass, alignItems: 'center', justifyContent: 'center' },
  img: { width: '100%', height: '100%' },
  ring: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: GridLayout.radius },
});
