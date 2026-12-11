/** The open pack's move layer: the dark "Auf ein Pack ziehen" tray (in the action bar's place) and the lifted sticker(s). */
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { barIn, barOut } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Elevation, Fonts, FontSize, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import { MoveTray } from './MoveTray';
import type { MoveTarget, TrayLayout } from './packMoveMath';

/** Back-to-front offsets and tilts for the fanned multi-sticker stack (index 0 = top/grabbed). */
const FAN_LAYERS = [
  { tx: 0, ty: 0, rotate: '0deg', scale: 1, opacity: 1 },
  { tx: -8, ty: 4, rotate: '-7deg', scale: 0.94, opacity: 0.95 },
  { tx: 8, ty: 6, rotate: '8deg', scale: 0.9, opacity: 0.9 },
] as const;

interface PackMoveLayerProps {
  showTray: boolean;
  trayStyle: StyleProp<ViewStyle>;
  /** Width of the tray box itself (matches the sticker grid width on tablets). */
  trayBoxStyle: StyleProp<ViewStyle>;
  targets: MoveTarget[];
  rows: number;
  onRows: (rows: number) => void;
  hover: number | null;
  onPressSlot: (slot: number) => void;
  onTrayLayout: (layout: TrayLayout) => void;
  page: number;
  onPage: (page: number) => void;
  onClose: () => void;
  /** URIs of the lifted sticker(s), grabbed sticker first (at most 3); empty when not dragging. */
  liftedUris: string[];
  /** Total number of stickers being dragged (shows a count badge when > 1). */
  liftedCount: number;
  /** Full tile side from the grid so the lifted sticker matches its real size. */
  liftedSize: number;
  liftedStyle: AnimatedStyle<ViewStyle>;
}

export function PackMoveLayer(p: PackMoveLayerProps) {
  const { colors } = useTheme();
  return (
    <>
      {p.showTray ? (
        <View pointerEvents="box-none" style={p.trayStyle}>
          <Animated.View entering={barIn} exiting={barOut} style={p.trayBoxStyle}>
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
        </View>
      ) : null}
      {p.liftedUris.length > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.lifted, { width: p.liftedSize, height: p.liftedSize }, p.liftedStyle]}
        >
          {[...p.liftedUris].reverse().map((uri, revIdx) => {
            const depth = p.liftedUris.length - 1 - revIdx;
            const f = FAN_LAYERS[Math.min(depth, FAN_LAYERS.length - 1)]!;
            return (
              <View
                key={`${uri}-${depth}`}
                style={[
                  styles.card,
                  {
                    opacity: f.opacity,
                    transform: [{ translateX: f.tx }, { translateY: f.ty }, { rotate: f.rotate }, { scale: f.scale }],
                  },
                ]}
              >
                <Image source={{ uri }} style={styles.img} resizeMode="cover" />
              </View>
            );
          })}
          {p.liftedCount > 1 ? (
            <View style={[styles.badge, { backgroundColor: colors.accent }]}>
              <Text style={[styles.badgeText, { color: colors.accentOn }]}>{p.liftedCount}</Text>
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  lifted: { position: 'absolute', left: 0, top: 0 },
  card: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: -Space.xs,
    right: -Space.xs,
    minWidth: 26,
    height: 26,
    paddingHorizontal: Space.xs + 2,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: Brand.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Elevation.floating,
  },
  badgeText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
});
