/** Floating bottom navigation pill that fluidly morphs its width to host contextual action bars. */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { PressableScale, SlidingPill, useDragToSelect, useSlidingIndicator } from '../motion';
import { pagerIndicatorEdges, type ItemLayout } from '../motion/useSlidingIndicator';
import { useTheme } from '../ThemeContext';
import { Elevation, Radii, SheetLayout, Space } from '../theme';
import { GallerySelectionBar } from './CreateTab/GallerySelectionBar';
import type { SelectionBarState } from './CreateTab/selectionBarLogic';
import {
  type BottomBarOverlay,
  NAV_BAR_BOTTOM,
  NAV_ITEM_HEIGHT,
  NAV_PILL_HEIGHT,
  NAV_PILL_PADDING,
} from './navMetrics';
import { hasNavDrop, NavDrop } from './NavDrop';
import { NAV_DROP_OUTSET, navDropTabs } from './NavDrop/navDropMath';
import { useNavDrop } from './NavDrop/useNavDrop';
import { MAIN_TABS, NavTabLabel, type MainTab } from './NavTabLabel';

export { MAIN_TABS, type MainTab };

interface BottomNavProps {
  active: MainTab;
  /** The content pager owns the pill after a page swipe until the nav is grabbed. */
  pagerPosition?: SharedValue<number>;
  pagerFollowing?: SharedValue<boolean>;
  onSelect: (tab: MainTab) => void;
  /** Tap on the tab that is already open: "Erstellen" scrolls to the top, "Packs" goes back to all packs. */
  onReselect?: (tab: MainTab) => void;
  /** Gallery selection reported by CreateTab: replaces the tabs inside the same morphing capsule. */
  selection?: SelectionBarState | null;
  /** Contextual action bar (Packs selection, sticker actions, All Stickers): morphs the same capsule. */
  actionBar?: BottomBarOverlay | null;
}

const ITEM_HEIGHT = NAV_ITEM_HEIGHT;
const PILL_PADDING = NAV_PILL_PADDING;
const BAR_PADDING_TOP = Space.sm;
const BAR_PADDING_BOTTOM = NAV_BAR_BOTTOM;
const FLUID_SPRING = { damping: 16, stiffness: 210, mass: 0.85 };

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

export const BottomNav: React.FC<BottomNavProps> = ({
  active,
  onSelect,
  onReselect,
  pagerPosition,
  pagerFollowing,
  selection: selectionBar = null,
  actionBar = null,
}) => {
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const maxCapsuleWidth = Math.max(0, Math.min(windowWidth - Space.lg * 2, SheetLayout.maxWidth));
  const hasOverlay = selectionBar !== null || actionBar !== null;

  // Keep the last overlay content rendered briefly while the capsule morphs back to the tabs.
  const [shownSelection, setShownSelection] = useState(selectionBar);
  const [shownAction, setShownAction] = useState(actionBar);
  if (selectionBar && selectionBar !== shownSelection) {
    setShownSelection(selectionBar);
    if (shownAction) setShownAction(null);
  }
  if (actionBar && actionBar !== shownAction) {
    setShownAction(actionBar);
    if (shownSelection) setShownSelection(null);
  }

  const reduceMotion = useReducedMotion();
  const [tabsWidth, setTabsWidth] = useState(0);
  const [selectionWidth, setSelectionWidth] = useState(0);
  const mode = useSharedValue(hasOverlay ? 1 : 0);
  const capsuleWidth = useSharedValue(0);

  const maxOverlayInnerWidth = Math.max(0, maxCapsuleWidth - PILL_PADDING * 2 - 2);
  const measuredSelectionCapsule =
    selectionWidth > 0 ? selectionWidth + PILL_PADDING * 2 + 2 : Math.max(tabsWidth || 240, 260);
  const targetOverlayWidth = actionBar
    ? Math.min(maxCapsuleWidth, Math.max(tabsWidth || 240, actionBar.desiredWidth ?? maxCapsuleWidth))
    : Math.min(maxCapsuleWidth, Math.max(tabsWidth || 200, measuredSelectionCapsule));

  useEffect(() => {
    const to = hasOverlay ? 1 : 0;
    mode.set(reduceMotion ? to : withSpring(to, FLUID_SPRING));
    if (tabsWidth <= 0) return;
    const nextW = hasOverlay ? targetOverlayWidth : tabsWidth;
    if (capsuleWidth.get() <= 0 || reduceMotion) {
      capsuleWidth.set(nextW);
    } else {
      capsuleWidth.set(withSpring(nextW, FLUID_SPRING));
    }
  }, [hasOverlay, targetOverlayWidth, tabsWidth, reduceMotion, mode, capsuleWidth]);

  const capsuleStyle = useAnimatedStyle(() => {
    const m = Math.max(0, Math.min(1, mode.get()));
    const squeeze = reduceMotion ? 1 : 1 - Math.sin(m * Math.PI) * 0.045;
    const w = capsuleWidth.get();
    return {
      ...(w > 0 ? { width: w } : null),
      transform: [{ scaleY: squeeze }],
    };
  });

  const tabsFade = useAnimatedStyle(() => {
    const m = Math.max(0, Math.min(1, mode.get()));
    return { opacity: 1 - m, transform: [{ scale: 1 - m * 0.04 }] };
  });

  const overlayFade = useAnimatedStyle(() => {
    const m = Math.max(0, Math.min(1, mode.get()));
    return { opacity: m, transform: [{ scale: 0.96 + m * 0.04 }] };
  });

  const selection = useSlidingIndicator(MAIN_TABS, active);
  const { items, left, right } = selection;
  useAnimatedReaction(
    () => (pagerFollowing?.get() && pagerPosition ? pagerIndicatorEdges(pagerPosition.get(), items.get()) : null),
    (edges) => {
      if (!edges) return;
      left.set(edges.left);
      right.set(edges.right);
    },
  );

  const drop = useNavDrop({ activeIndex: MAIN_TABS.indexOf(active), indicator: selection, pagerPosition, pagerFollowing });
  const [slots, setSlots] = useState<Partial<Record<MainTab, ItemLayout>>>({});
  const dropTabs = hasNavDrop ? navDropTabs(MAIN_TABS.map((id) => slots[id]), ITEM_HEIGHT) : null;
  const [held, setHeld] = useState<MainTab | null>(null);

  const drag = useDragToSelect({
    indicator: selection,
    keys: MAIN_TABS,
    activeKey: active,
    onSelect: (key) => onSelect(key as MainTab),
    onGrab: drop.grab,
    onRelease: drop.release,
  });

  const selectionContent = selectionBar ?? shownSelection;
  const activeContent = selectionBar
    ? (
        <View
          style={[styles.selectionSizer, maxOverlayInnerWidth > 0 && { width: maxOverlayInnerWidth }]}
          pointerEvents="box-none"
        >
          <GallerySelectionBar state={selectionBar} onContentWidth={setSelectionWidth} />
        </View>
      )
    : actionBar
      ? actionBar.content
      : selectionContent
        ? (
            <View
              style={[styles.selectionSizer, maxOverlayInnerWidth > 0 && { width: maxOverlayInnerWidth }]}
              pointerEvents="box-none"
            >
              <GallerySelectionBar state={selectionContent} />
            </View>
          )
        : shownAction
          ? shownAction.content
          : null;

  return (
    <View style={styles.bar} pointerEvents="box-none">
      <View style={styles.scrim} pointerEvents="none">
        <Svg width="100%" height={SCRIM_HEIGHT} pointerEvents="none">
          <Defs>
            <LinearGradient id="bottom-nav-scrim" x1="0" x2="0" y1="0" y2="1">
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
        style={[
          styles.capsule,
          { backgroundColor: colors.nav, borderColor: colors.navBorder, maxWidth: maxCapsuleWidth || undefined },
          capsuleStyle,
        ]}
      >
        <Animated.View
          style={[styles.tabsRow, tabsFade]}
          pointerEvents={hasOverlay ? 'none' : 'auto'}
          importantForAccessibility={hasOverlay ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={hasOverlay}
          onLayout={({ nativeEvent: { layout } }) => {
            const measured = Math.round(layout.width + PILL_PADDING * 2 + 2);
            if (measured > 0 && measured !== tabsWidth) {
              setTabsWidth(measured);
              if (capsuleWidth.get() <= 0) capsuleWidth.set(hasOverlay ? targetOverlayWidth : measured);
            }
          }}
        >
          <GestureDetector gesture={drag}>
            <View style={styles.tabsInner}>
              {!hasNavDrop && (
                <SlidingPill indicator={selection} height={ITEM_HEIGHT} color={colors.accent} style={styles.selection} />
              )}
              {MAIN_TABS.map((id, index) => {
                const on = active === id;
                return (
                  <PressableScale
                    key={id}
                    onLayout={(e) => {
                      selection.onItemLayout(id)(e);
                      const { x, width } = e.nativeEvent.layout;
                      setSlots((prev) => (prev[id]?.x === x && prev[id].width === width ? prev : { ...prev, [id]: { x, width } }));
                    }}
                    onPressIn={() => setHeld(id)}
                    onPressOut={() => setHeld(null)}
                    onPress={() => {
                      if (on) {
                        onReselect?.(id);
                        return;
                      }
                      drop.tap(index);
                      onSelect(id);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    style={styles.item}
                  >
                    {/* The native drop brings its own white labels and covers these. */}
                    <NavTabLabel tab={id} on={on && !hasNavDrop} />
                  </PressableScale>
                );
              })}
            </View>
          </GestureDetector>
        </Animated.View>

        <Animated.View
          style={[styles.overlayLayer, overlayFade]}
          pointerEvents={hasOverlay ? 'auto' : 'none'}
          importantForAccessibility={hasOverlay ? 'auto' : 'no-hide-descendants'}
          accessibilityElementsHidden={!hasOverlay}
        >
          {activeContent}
        </Animated.View>
      </Animated.View>

      {dropTabs && tabsWidth > 0 && (
        <Animated.View
          style={[styles.drop, tabsFade]}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <NavDrop
            width={tabsWidth}
            tabs={dropTabs}
            position={drop.position}
            reaching={held !== null && held !== active}
          />
        </Animated.View>
      )}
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
  capsule: {
    height: NAV_PILL_HEIGHT,
    padding: PILL_PADDING,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    boxShadow: Elevation.navPill,
    elevation: 12,
  },
  // Above the capsule's shadow layer, otherwise Android draws it behind; without a background it has no shadow itself.
  drop: { position: 'absolute', top: BAR_PADDING_TOP - NAV_DROP_OUTSET, elevation: 13 },
  tabsRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsInner: {
    flexDirection: 'row',
    gap: PILL_PADDING,
  },
  selection: { top: 0 },
  overlayLayer: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: PILL_PADDING,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionSizer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    height: ITEM_HEIGHT,
    paddingHorizontal: Space.lg + Space.xs,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
});
