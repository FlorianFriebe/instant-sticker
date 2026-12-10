/** The open pack's move layer: the dark "Auf ein Pack ziehen" tray (in the action bar's place) and the lifted sticker. */
import { Image, StyleSheet } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import type { ViewStyle } from 'react-native';
import { barIn, barOut } from '../../motion';
import { Radii } from '../../theme';
import { MoveTray } from './MoveTray';
import type { MoveTarget, TrayLayout } from './packMoveMath';
import { GHOST } from './useStickerDrag';

interface PackMoveLayerProps {
  showTray: boolean;
  trayStyle: ViewStyle;
  targets: MoveTarget[];
  rows: number;
  onRows: (rows: number) => void;
  hover: number | null;
  onPressSlot: (slot: number) => void;
  onTrayLayout: (layout: TrayLayout) => void;
  page: number;
  onPage: (page: number) => void;
  onClose: () => void;
  /** The sticker under the finger, or null. */
  ghostUri: string | null;
  ghostStyle: AnimatedStyle<ViewStyle>;
}

export function PackMoveLayer(p: PackMoveLayerProps) {
  return (
    <>
      {p.showTray ? (
        <Animated.View entering={barIn} exiting={barOut} style={p.trayStyle}>
          <MoveTray
            targets={p.targets}
            rows={p.rows}
            onRows={p.onRows}
            hover={p.hover}
            onPressSlot={p.onPressSlot}
            onLayoutInfo={p.onTrayLayout}
            page={p.page}
            onPage={p.onPage}
            onClose={p.onClose}
          />
        </Animated.View>
      ) : null}
      {p.ghostUri ? (
        <Animated.View pointerEvents="none" style={[styles.ghost, p.ghostStyle]}>
          <Image source={{ uri: p.ghostUri }} style={styles.ghostImg} resizeMode="contain" />
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  ghost: { position: 'absolute', left: 0, top: 0, width: GHOST, height: GHOST, borderRadius: Radii.lg, opacity: 0.92 },
  ghostImg: { width: '100%', height: '100%' },
});
