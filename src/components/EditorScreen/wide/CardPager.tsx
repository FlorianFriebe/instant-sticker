/** Circular tablet card pages with finger-tracked swipes and accessible page dots. */
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { glide, haptic, PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Motion, Radii, Space } from '../../../theme';

const CardSwipeContext = createContext<PanGesture | undefined>(undefined);
export const useCardSwipe = () => useContext(CardSwipeContext);

export function circularPage(page: number, direction: number, count: number) {
  'worklet';
  return ((page + direction) % count + count) % count;
}

function relativePage(index: number, position: number, count: number) {
  'worklet';
  return ((index - position + count / 2) % count + count) % count - count / 2;
}

function Slide({ index, count, position, width, active, children }: {
  index: number; count: number; position: SharedValue<number>; width: SharedValue<number>; active: boolean; children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: relativePage(index, position.get(), count) * (width.get() + Space.md) }],
  }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents={active ? 'auto' : 'none'}
    importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>{children}</Animated.View>;
}

interface CardPagerProps {
  page: number;
  onChange: (page: number) => void;
  pages: ReactNode[];
  disabled?: boolean;
}

export function CardPager({ page, onChange, pages, disabled = false }: CardPagerProps) {
  const { colors } = useTheme();
  const count = pages.length;
  const position = useSharedValue(page);
  const target = useSharedValue(page);
  const origin = useSharedValue(page);
  const width = useSharedValue(0);
  useEffect(() => {
    const currentTarget = target.get();
    const delta = relativePage(page, currentTarget, count);
    if (delta !== 0) {
      target.set(currentTarget + delta);
      position.set(glide(currentTarget + delta));
    }
  }, [page, count, position, target]);
  const swipe = usePanGesture({
    enabled: !disabled,
    maxPointers: 1,
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onActivate: () => {
      'worklet';
      cancelAnimation(position);
      origin.set(position.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (width.get() > 0) position.set(origin.get() - Math.max(-1, Math.min(1, e.translationX / (width.get() + Space.md))));
    },
    onDeactivate: (e) => {
      'worklet';
      const commit = !e.canceled && (Math.abs(e.translationX) >= width.get() * Motion.swipeCommitFraction || Math.abs(e.velocityX) >= Motion.swipeCommitVelocity);
      const direction = (Math.abs(e.velocityX) >= Motion.swipeCommitVelocity ? e.velocityX : e.translationX) < 0 ? 1 : -1;
      const next = commit ? Math.round(origin.get()) + direction : target.get();
      const nextPage = circularPage(next, 0, count);
      target.set(next);
      position.set(glide(next));
      if (commit && nextPage !== page) {
        scheduleOnRN(haptic, 'snap');
        scheduleOnRN(onChange, nextPage);
      }
    },
  });
  return (
    <View style={styles.stack}>
      <GestureDetector gesture={swipe}>
        <View style={styles.window} onLayout={(e) => width.set(e.nativeEvent.layout.width)}>
          <CardSwipeContext.Provider value={swipe}>
            {pages.map((content, index) => <Slide key={index} index={index} count={count} position={position} width={width} active={index === page}>{content}</Slide>)}
          </CardSwipeContext.Provider>
        </View>
      </GestureDetector>
      <View style={styles.dots}>
        {pages.map((_, i) => (
          <PressableScale key={i} accessibilityRole="button" accessibilityLabel={`Seite ${i + 1} von ${count}`}
            accessibilityState={{ selected: i === page }} onPress={() => { if (!disabled) onChange(i); }} style={styles.target}>
            <View style={[styles.dot, { backgroundColor: i === page ? colors.accent : colors.handle }]} />
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1, gap: Space.xs },
  window: { flex: 1, overflow: 'hidden' },
  dots: { flexDirection: 'row', justifyContent: 'center' },
  target: { width: Space.xl, height: Space.lg, alignItems: 'center', justifyContent: 'center' },
  dot: { width: Space.xs, height: Space.xs, borderRadius: Radii.pill },
});
