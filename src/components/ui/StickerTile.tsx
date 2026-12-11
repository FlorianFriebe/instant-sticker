import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Motion, Radii, TileLayout } from '../../theme';

interface StickerTileProps {
  uri: string;
  size: number;
  selected?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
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
  selected = false,
  onPress,
  onLongPress,
  accessibilityLabel = 'Sticker',
  children,
}: StickerTileProps) {
  const { colors } = useTheme();
  const ring = (
    <View
      pointerEvents="none"
      style={[
        styles.ring,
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
    </>
  );
  const tileStyle = [styles.tile, { width: size, height: size, backgroundColor: colors.thumb }];
  if (!onPress && !onLongPress) return <View style={tileStyle}>{body}</View>;
  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
      pressedScale={Motion.pressScaleDeep}
      style={tileStyle}
    >
      {body}
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  tile: { borderRadius: Radii.lg, overflow: 'hidden' },
  img: { width: '100%', height: '100%' },
  ring: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: Radii.lg },
});
