/** One target slot ("+ Neu" or a pack mosaic) in the dark MoveTray with magnetic hover feedback. */
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Plus } from '../../icons';
import { listLayout, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Motion, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import type { MoveTarget, TrayMetrics } from './packMoveMath';
import { stickerStillUri } from './stickerUri';

export interface MoveTraySlotProps {
  target: MoveTarget | null;
  metrics: TrayMetrics;
  wide: boolean;
  hovered: boolean;
  onPress: () => void;
}

export function MoveTraySlot({ target, metrics, wide, hovered, onPress }: MoveTraySlotProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion() ?? false;
  const ok = target ? target.ok : true;
  const active = hovered && ok;
  const targetScale = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(targetScale);
    if (reduceMotion) {
      targetScale.set(1);
      return;
    }
    targetScale.set(withSpring(active ? Motion.stackTargetScale : 1, Motion.snap));
  }, [active, reduceMotion, targetScale]);

  const boxAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: targetScale.get() }],
  }));

  const stickers = target ? target.pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 4) : [];
  const cellStyle = { width: metrics.cellWidth, height: metrics.cellHeight };
  const boxSize = { width: metrics.mosaic, height: metrics.mosaic };
  const miniSide = (metrics.mosaic - 12) / 2;

  return (
    <Animated.View layout={reduceMotion ? undefined : listLayout}>
      <PressableScale
        onPress={onPress}
        disabled={!ok}
        accessibilityRole="button"
        accessibilityLabel={target ? `In „${target.pack.name}“ verschieben` : 'In ein neues Pack verschieben'}
        style={[styles.cell, cellStyle, !ok && styles.off]}
      >
        <Animated.View style={boxAnimStyle}>
          {target ? (
            <View
              style={[
                styles.mosaic,
                boxSize,
                { backgroundColor: colors.card },
                active && { borderColor: colors.accent },
              ]}
            >
              {[0, 1, 2, 3].map((k) => (
                <View
                  key={k}
                  style={[styles.mini, { width: miniSide, height: miniSide, backgroundColor: colors.segment }]}
                >
                  {stickers[k] ? <Image source={{ uri: stickerStillUri(stickers[k]!) }} style={styles.miniImg} /> : null}
                </View>
              ))}
            </View>
          ) : (
            <View
              style={[
                styles.newBox,
                boxSize,
                { borderColor: active ? colors.accent : colors.handle },
                active && styles.newBoxActive,
              ]}
            >
              <Plus size={wide ? 24 : 20} color={Brand.white} weight="bold" />
            </View>
          )}
        </Animated.View>
        <Text
          style={[
            styles.cellLabel,
            wide && styles.cellLabelWide,
            { color: Brand.white, maxWidth: metrics.cellWidth - Space.xs },
          ]}
          numberOfLines={1}
        >
          {target ? target.pack.name : 'Neu'}
        </Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center', gap: Space.xs },
  off: { opacity: 0.35 },
  mosaic: {
    borderRadius: Radii.md,
    padding: Space.xxs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.xxs,
    alignContent: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  newBox: {
    borderRadius: Radii.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBoxActive: { borderStyle: 'solid' },
  mini: { borderRadius: Radii.xs, overflow: 'hidden' },
  miniImg: { width: '100%', height: '100%' },
  cellLabel: { fontFamily: Fonts.medium, fontSize: FontSize.xs },
  cellLabelWide: { fontSize: FontSize.sm },
});
