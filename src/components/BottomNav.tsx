import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './ui/Text';
import { PlusSquare, Stack } from '../icons';
import { GestureDetector } from 'react-native-gesture-handler';
import { useAnimatedReaction, type SharedValue } from 'react-native-reanimated';
import { PressableScale, SlidingPill, useDragToSelect, useSlidingIndicator } from '../motion';
import { useTheme } from '../ThemeContext';
import { pagerIndicatorEdges } from '../motion/useSlidingIndicator';
import { Fonts, FontSize, Radii, Space } from '../theme';

export type MainTab = 'create' | 'packs';

interface BottomNavProps {
  active: MainTab;
  /** The content pager owns the pill after a page swipe until the nav is grabbed. */
  pagerPosition?: SharedValue<number>;
  pagerFollowing?: SharedValue<boolean>;
  onSelect: (tab: MainTab) => void;
  /** Tap on the tab that is already open: "Erstellen" scrolls to the top, "Packs" goes back to all packs. */
  onReselect?: (tab: MainTab) => void;
}

const ITEM_HEIGHT = 48;
const ICON_SIZE = 20;
const PILL_PADDING = Space.xs + 2;
const BAR_PADDING_TOP = Space.sm;
// Room for the Android gesture/navigation bar (edge-to-edge).
const BAR_PADDING_BOTTOM = Platform.OS === 'android' ? Space.xl : Space.md;

/**
 * Height the floating nav covers at the bottom of the tab screens.
 * Scroll content and bottom bars of those screens keep at least this much space.
 */
export const BOTTOM_NAV_SPACE = BAR_PADDING_TOP + ITEM_HEIGHT + PILL_PADDING * 2 + BAR_PADDING_BOTTOM;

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
 * Dark pill with the two main tabs, floating over the content (no background strip).
 * The orange selection glides (and stretches) to the new tab with a spring and a
 * tick; it can also be dragged across, with resistance past the ends.
 */
export const BottomNav: React.FC<BottomNavProps> = ({ active, onSelect, onReselect, pagerPosition, pagerFollowing }) => {
  const { colors } = useTheme();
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
      <GestureDetector gesture={drag}>
        <View style={[styles.pill, { backgroundColor: colors.nav }]}>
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
  pill: {
    flexDirection: 'row',
    gap: PILL_PADDING,
    padding: PILL_PADDING,
    borderRadius: Radii.pill,
    elevation: 8,
  },
  selection: { top: PILL_PADDING },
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
