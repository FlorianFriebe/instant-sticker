/** "Pack-Liste" and "Alle Sticker" side by side: the switch slides from one to the other, they never overlap. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { glide, useSlidingIndicator } from '../../motion';
import { SegmentedTabs } from '../ui';

export type PackView = 'packs' | 'stickers';

const VIEWS: PackView[] = ['packs', 'stickers'];
const OPTIONS = [
  { value: 'packs' as const, label: 'Pack-Liste' },
  { value: 'stickers' as const, label: 'Alle Sticker' },
];

/** State of the two views: which one is open, how far the slide is, and the thumb both switches share. */
export function usePackViews(available: boolean) {
  const [chosen, setChosen] = useState<PackView>('packs');
  const view: PackView = available ? chosen : 'packs';
  /** "Alle Sticker" exists only while it is open or still sliding out. */
  const [leaving, setLeaving] = useState(false);
  const [lastView, setLastView] = useState(view);
  if (view !== lastView) {
    setLastView(view);
    setLeaving(view === 'packs');
  }
  /** 0 = pack list, 1 = all stickers. */
  const position = useSharedValue(0);
  const width = useSharedValue(0);
  const thumb = useSlidingIndicator(VIEWS, view);

  const latest = useRef(view);
  const left = useCallback(() => {
    if (latest.current === 'packs') setLeaving(false);
  }, []);
  useEffect(() => {
    latest.current = view;
    position.set(
      glide(view === 'stickers' ? 1 : 0, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(left);
      }),
    );
  }, [view, position, left]);

  /** Where the pack list stands (dp): "Alle Sticker" opens at the same height, so the switch does not jump. */
  const [startOffset, setStartOffset] = useState(0);
  /** `offset` = where the open list stands now; the other one takes it over. */
  const choose = (next: PackView, offset: number, packList: React.RefObject<ScrollViewInstance | null>) => {
    if (next === view) return;
    if (next === 'stickers') setStartOffset(offset);
    else packList.current?.scrollTo({ y: offset, animated: false });
    setChosen(next);
  };

  return { view, stickersMounted: view === 'stickers' || leaving, position, width, thumb, startOffset, choose };
}

type PackViews = ReturnType<typeof usePackViews>;

/**
 * The switch inside one of the two lists. It scrolls with its list, but while the lists slide it moves against them:
 * each list shows its part of the same switch, so it seems to stand still.
 */
export function PackViewSwitch({ views, of, onChange }: { views: PackViews; of: PackView; onChange: (view: PackView) => void }) {
  const { position, width } = views;
  const index = VIEWS.indexOf(of);
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: (position.get() - index) * width.get() }] }));
  return (
    <Animated.View testID={of === views.view ? 'pack-view-switch' : undefined} style={[styles.fullRow, still]}>
      <SegmentedTabs shape="control" options={OPTIONS} value={views.view} onChange={onChange} thumb={views.thumb} height={36} />
    </Animated.View>
  );
}

interface PackViewPanesProps {
  views: PackViews;
  packs: React.ReactNode;
  /** Null while "Alle Sticker" is not needed. */
  stickers: React.ReactNode;
}

/** Both lists next to each other, clipped to the page. */
export function PackViewPanes({ views, packs, stickers }: PackViewPanesProps) {
  const { view, position, width } = views;
  return (
    <View style={styles.frame} onLayout={(e) => width.set(e.nativeEvent.layout.width)}>
      <Pane index={0} position={position} width={width} open={view === 'packs'}>
        {packs}
      </Pane>
      {stickers ? (
        <Pane index={1} position={position} width={width} open={view === 'stickers'}>
          {stickers}
        </Pane>
      ) : null}
    </View>
  );
}

interface PaneProps {
  index: number;
  position: SharedValue<number>;
  width: SharedValue<number>;
  open: boolean;
  children: React.ReactNode;
}

function Pane({ index, position, width, open, children }: PaneProps) {
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (index - position.get()) * width.get() }] }));
  return (
    <Animated.View
      style={[styles.pane, slide]}
      pointerEvents={open ? 'auto' : 'none'}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!open}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, overflow: 'hidden' },
  pane: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  fullRow: { width: '100%' },
});
