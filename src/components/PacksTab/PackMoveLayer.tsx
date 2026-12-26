/** The open pack's move layer: the dark "Auf ein Pack ziehen" tray (in the action bar's place) and the lifted sticker(s). */
import { type ReactNode, useEffect, useRef } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type AnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { barIn, barOut, quickGlide } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Elevation, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { NAV_PILL_HEIGHT } from '../navMetrics';
import { Text } from '../ui/Text';
import { MoveTray } from './MoveTray';
import type { MoveTarget, TrayLayout } from './packMoveMath';
import type { StickerDragSettle } from './useStickerDrag';

/** Back-to-front offsets and tilts for the fanned multi-sticker stack (index 0 = top/grabbed). */
const FAN_LAYERS = [
  { tx: 0, ty: 0, deg: 0, scale: 1, opacity: 1 },
  { tx: -8, ty: 4, deg: -Motion.stackFanDeg, scale: 0.94, opacity: 0.95 },
  { tx: 8, ty: 6, deg: Motion.stackFanDeg, scale: 0.9, opacity: 0.9 },
] as const;

interface StackCardProps {
  uri: string;
  depth: number;
  fanProgress: SharedValue<number>;
  reduceMotion: boolean;
}

function StackCard({ uri, depth, fanProgress, reduceMotion }: StackCardProps) {
  const f = FAN_LAYERS[Math.min(depth, FAN_LAYERS.length - 1)]!;
  const animStyle = useAnimatedStyle(() => {
    const p = reduceMotion ? 1 : fanProgress.get();
    return {
      opacity: f.opacity,
      transform: [
        { translateX: f.tx * p },
        { translateY: f.ty * p },
        { rotate: `${reduceMotion ? 0 : f.deg * p}deg` },
        { scale: 1 - (1 - f.scale) * p },
      ],
    };
  });
  return (
    <Animated.View style={[styles.card, animStyle]}>
      <Image source={{ uri }} style={styles.img} resizeMode="cover" />
    </Animated.View>
  );
}

interface PackMoveLayerProps {
  showTray: boolean;
  trayStyle: StyleProp<ViewStyle>;
  /** Width of the tray box itself (matches the sticker grid width on tablets). */
  trayBoxStyle: StyleProp<ViewStyle>;
  /** Short notice (Toast) right above the tray, or above the bottom bar while the tray is closed. */
  notice?: ReactNode;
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
  /** Pending settle animation after release (drop shrink/fade, or cancel glide back to lift origin). */
  settle?: StickerDragSettle | null;
  onSettleComplete?: (key: number) => void;
}

export function PackMoveLayer(p: PackMoveLayerProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion() ?? false;
  const fanProgress = useSharedValue(0);
  const settleX = useSharedValue(0);
  const settleY = useSharedValue(0);
  const settleScale = useSharedValue(1);
  const settleOpacity = useSharedValue(1);
  const activeSettleKey = useRef<number | null>(null);
  const wasFanned = useRef(false);
  const onSettleCompleteRef = useRef(p.onSettleComplete);
  useEffect(() => {
    onSettleCompleteRef.current = p.onSettleComplete;
  });

  const isDragging = p.liftedUris.length > 0;
  const isFannedDrag = p.liftedUris.length > 1;
  const settle = isDragging ? null : (p.settle ?? null);

  const finishSettle = (key: number) => {
    if (activeSettleKey.current !== key) return;
    activeSettleKey.current = null;
    onSettleCompleteRef.current?.(key);
  };

  useEffect(() => {
    if (isDragging) {
      activeSettleKey.current = null;
      cancelAnimation(settleX);
      cancelAnimation(settleY);
      cancelAnimation(settleScale);
      cancelAnimation(settleOpacity);
      settleOpacity.set(1);
      settleScale.set(1);

      if (isFannedDrag && !wasFanned.current) {
        wasFanned.current = true;
        cancelAnimation(fanProgress);
        if (reduceMotion) {
          fanProgress.set(1);
        } else {
          fanProgress.set(0);
          fanProgress.set(withSpring(1, Motion.snap));
        }
      } else if (!isFannedDrag) {
        wasFanned.current = false;
        cancelAnimation(fanProgress);
        fanProgress.set(0);
      }
      return;
    }
    wasFanned.current = false;
    if (!settle) {
      cancelAnimation(fanProgress);
      fanProgress.set(0);
    }
  }, [isDragging, isFannedDrag, settle, reduceMotion, fanProgress, settleX, settleY, settleScale, settleOpacity]);

  useEffect(() => {
    if (!settle) {
      activeSettleKey.current = null;
      return;
    }
    const key = settle.key;
    activeSettleKey.current = key;
    cancelAnimation(settleX);
    cancelAnimation(settleY);
    cancelAnimation(settleScale);
    cancelAnimation(settleOpacity);

    if (reduceMotion) {
      settleX.set(settle.toX);
      settleY.set(settle.toY);
      settleScale.set(1);
      settleOpacity.set(0);
      finishSettle(key);
      return;
    }

    settleX.set(settle.fromX);
    settleY.set(settle.fromY);
    settleScale.set(Motion.stackTargetScale);
    settleOpacity.set(1);
    cancelAnimation(fanProgress);
    fanProgress.set(quickGlide(0));

    if (settle.kind === 'drop') {
      settleX.set(withTiming(settle.toX, { duration: Motion.stackSettleMs }));
      settleY.set(withTiming(settle.toY, { duration: Motion.stackSettleMs }));
      settleScale.set(withTiming(0.45, { duration: Motion.stackSettleMs }));
      settleOpacity.set(
        withTiming(0, { duration: Motion.stackSettleMs }, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(finishSettle, key);
        })
      );
    } else {
      settleY.set(quickGlide(settle.toY));
      settleScale.set(quickGlide(1));
      settleX.set(
        quickGlide(settle.toX, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(finishSettle, key);
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by settle.key; SharedValues are stable
  }, [settle?.key, reduceMotion]);

  const settleStyle = useAnimatedStyle(() => ({
    opacity: settleOpacity.get(),
    transform: [
      { translateX: settleX.get() },
      { translateY: settleY.get() },
      { scale: settleScale.get() },
    ],
  }));

  const displayUris = isDragging ? p.liftedUris : settle ? settle.uris : [];
  const displayCount = isDragging ? p.liftedCount : settle ? settle.count : 0;
  const showStack = isDragging || (settle !== null && !reduceMotion);

  return (
    <>
      <View pointerEvents="box-none" style={p.trayStyle}>
        {p.notice}
        {p.showTray ? (
          <Animated.View
            entering={reduceMotion ? undefined : barIn}
            exiting={reduceMotion ? undefined : barOut}
            style={p.trayBoxStyle}
          >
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
        ) : (
          <View pointerEvents="none" style={styles.navSpace} />
        )}
      </View>
      {showStack && displayUris.length > 0 ? (
        <Animated.View
          pointerEvents="none"
          testID={isDragging ? 'pack-move-lifted' : 'pack-move-settle'}
          style={[
            styles.lifted,
            { width: p.liftedSize, height: p.liftedSize },
            isDragging ? p.liftedStyle : settleStyle,
          ]}
        >
          {[...displayUris].reverse().map((uri, revIdx) => {
            const depth = displayUris.length - 1 - revIdx;
            return (
              <StackCard
                key={`${uri}-${depth}`}
                uri={uri}
                depth={depth}
                fanProgress={fanProgress}
                reduceMotion={reduceMotion}
              />
            );
          })}
          {displayCount > 1 ? (
            <View style={[styles.badge, { backgroundColor: colors.accent }]}>
              <Text style={[styles.badgeText, { color: colors.accentOn }]}>{displayCount}</Text>
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  navSpace: { height: NAV_PILL_HEIGHT },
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
