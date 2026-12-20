import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './ui/Text';
import { PlusSquare, Stack } from '../icons';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { PressableScale, SlidingPill, quickGlide, useDragToSelect, useSlidingIndicator } from '../motion';
import { GallerySelectionBar } from './CreateTab/GallerySelectionBar';
import type { SelectionBarState } from './CreateTab/selectionBarLogic';
import { NAV_ITEM_HEIGHT, NAV_PILL_PADDING } from './navMetrics';
import { useTheme } from '../ThemeContext';
import { pagerIndicatorEdges } from '../motion/useSlidingIndicator';
import { Elevation, Fonts, FontSize, Radii, Space } from '../theme';

export type MainTab = 'create' | 'packs';

interface BottomNavProps {
  active: MainTab;
  /** The content pager owns the pill after a page swipe until the nav is grabbed. */
  pagerPosition?: SharedValue<number>;
  pagerFollowing?: SharedValue<boolean>;
  onSelect: (tab: MainTab) => void;
  /** Tap on the tab that is already open: "Erstellen" scrolls to the top, "Packs" goes back to all packs. */
  onReselect?: (tab: MainTab) => void;
  /**
   * Gallery selection reported by CreateTab: while set, the same bar shows the selection
   * content (×, count, action) and the tabs are neither tappable nor visible to screen readers.
   */
  selection?: SelectionBarState | null;
}

const ITEM_HEIGHT = NAV_ITEM_HEIGHT;
const ICON_SIZE = 20;
const PILL_PADDING = NAV_PILL_PADDING;
const BAR_PADDING_TOP = Space.sm;
// Room for the Android gesture/navigation bar (edge-to-edge).
const BAR_PADDING_BOTTOM = Platform.OS === 'android' ? Space.xl : Space.md;

/**
 * Height the floating nav covers at the bottom of the tab screens.
 * Scroll content and bottom bars of those screens keep at least this much space.
 */
export const BOTTOM_NAV_SPACE = BAR_PADDING_TOP + ITEM_HEIGHT + PILL_PADDING * 2 + BAR_PADDING_BOTTOM;

/** Height of the soft bottom fade that gently separates the floating pill from scrolling media. */
const SCRIM_HEIGHT = BOTTOM_NAV_SPACE + Space.xl + Space.sm;

/**
 * How far the tab screens and the nav must stay above the bottom: 0 on phones (the nav's own
 * padding covers the gesture bar), the rest of a taller system bar such as a tablet's taskbar.
 */
export function useBottomBarLift(): number {
  const bottom = useSafeAreaInsets().bottom;
  return bottom > BAR_PADDING_BOTTOM ? bottom - BAR_PADDING_BOTTOM + Space.sm : 0;
}

const TABS: { id: MainTab; label: string; Icon: typeof PlusSquare }[] = [
  { id: 'create', label: 'Erstellen', Icon: PlusSquare },
  { id: 'packs', label: 'Packs', Icon: Stack },
];
/** Left-to-right order of the main tabs (also used for the content slide direction). */
export const MAIN_TABS: MainTab[] = TABS.map((t) => t.id);

/**
 * Dark pill with the two main tabs, floating over a soft bottom fade scrim so photos and
 * stickers dissolve gently beneath it. The orange selection glides (and stretches) to the new
 * tab with a spring and a tick; it can also be dragged across, with resistance past the ends.
 */
export const BottomNav: React.FC<BottomNavProps> = ({ active, onSelect, onReselect, pagerPosition, pagerFollowing, selection: selectionBar = null }) => {
  const { colors } = useTheme();
  const selecting = selectionBar !== null;
  // Keep the last selection drawn while the bar fades back to the tabs.
  const [shown, setShown] = useState(selectionBar);
  if (selectionBar && selectionBar !== shown) setShown(selectionBar);
  const reduceMotion = useReducedMotion();
  // 0 = tabs, 1 = selection; a new target starts from the visible value, so 0 to 1 to 0 never jumps.
  const mode = useSharedValue(selecting ? 1 : 0);
  useEffect(() => {
    const to = selecting ? 1 : 0;
    mode.set(reduceMotion ? to : quickGlide(to));
  }, [selecting, reduceMotion, mode]);
  const tabsFade = useAnimatedStyle(() => ({ opacity: 1 - mode.get() }));
  const selectionFade = useAnimatedStyle(() => ({ opacity: mode.get() }));
  const selection = useSlidingIndicator(MAIN_TABS, active);
  const { items, left, right } = selection;
  // The header, page and navigation pill share the same position throughout
  // a content swipe; directly grabbing the nav takes over from that visible point.
  useAnimatedReaction(
    () => pagerFollowing?.get() && pagerPosition
      ? pagerIndicatorEdges(pagerPosition.get(), items.get()) : null,
    (edges) => {
      if (!edges) return;
      left.set(edges.left);
      right.set(edges.right);
    },
  );
  const drag = useDragToSelect({
    indicator: selection,
    keys: MAIN_TABS,
    activeKey: active,
    onSelect: (key) => onSelect(key as MainTab),
    onGrab: () => {
      'worklet';
      pagerFollowing?.set(false);
    },
  });
  return (
    <View style={styles.bar} pointerEvents="box-none">
      <View style={styles.scrim} pointerEvents="none">
        <Svg width="100%" height={SCRIM_HEIGHT} pointerEvents="none">
          <Defs>
            <LinearGradient id="bottom-nav-scrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.bg} stopOpacity={0} />
              <Stop offset="0.35" stopColor={colors.bg} stopOpacity={0.28} />
              <Stop offset="0.68" stopColor={colors.bg} stopOpacity={0.76} />
              <Stop offset="1" stopColor={colors.bg} stopOpacity={0.94} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#bottom-nav-scrim)" />
        </Svg>
      </View>
      <Animated.View
        style={tabsFade}
        pointerEvents={selecting ? 'none' : 'auto'}
        importantForAccessibility={selecting ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={selecting}
      >
        <GestureDetector gesture={drag}>
          <View style={[styles.pill, { backgroundColor: colors.nav, borderColor: colors.navBorder }]}>
            <SlidingPill indicator={selection} height={ITEM_HEIGHT} color={colors.accent} style={styles.selection} />
            {TABS.map(({ id, label, Icon }) => {
              const on = active === id;
              const fg = on ? colors.accentOn : colors.navText;
              return (
                <PressableScale
                  key={id}
                  onLayout={selection.onItemLayout(id)}
                  onPress={() => {
                    if (on) onReselect?.(id);
                    else onSelect(id);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={styles.item}
                >
                  <Icon size={ICON_SIZE} color={fg} weight={on ? 'bold' : 'regular'} />
                  <Text style={[styles.label, { color: fg, fontFamily: on ? Fonts.semibold : Fonts.medium }]}>
                    {label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </GestureDetector>
      </Animated.View>
      <Animated.View
        style={[styles.selectionLayer, selectionFade]}
        pointerEvents={selecting ? 'box-none' : 'none'}
        importantForAccessibility={selecting ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!selecting}
      >
        {shown ? (
          <View style={[styles.pill, styles.selectionPill, { backgroundColor: colors.nav, borderColor: colors.navBorder }]}>
            <GallerySelectionBar state={shown} />
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingTop: BAR_PADDING_TOP,
    paddingBottom: BAR_PADDING_BOTTOM,
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: SCRIM_HEIGHT,
  },
  pill: {
    flexDirection: 'row',
    gap: PILL_PADDING,
    padding: PILL_PADDING,
    borderRadius: Radii.pill,
    borderWidth: 1,
    boxShadow: Elevation.navPill,
    elevation: 12,
  },
  selection: { top: PILL_PADDING },
  // Lies over the tabs at the same spot; wider than the tabs, but never wider than the screen.
  selectionLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: BAR_PADDING_BOTTOM,
    paddingHorizontal: Space.lg,
    alignItems: 'center',
  },
  selectionPill: { maxWidth: '100%' },
  item: {
    height: ITEM_HEIGHT,
    paddingHorizontal: Space.lg + Space.xs,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  label: { fontSize: FontSize.lg },
});
