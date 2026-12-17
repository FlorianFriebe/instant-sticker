/** Tablet card pages with horizontal swipes and accessible page dots. */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Motion, Radii, Space } from '../../../theme';

interface CardPagerProps {
  count: number;
  page: number;
  onChange: (page: number) => void;
  children: ReactNode;
}

export function CardPager({ count, page, onChange, children }: CardPagerProps) {
  const { colors } = useTheme();
  const swipe = usePanGesture({
    maxPointers: 1,
    activeOffsetX: [-Motion.swipeActivate, Motion.swipeActivate],
    failOffsetY: [-Motion.swipeActivate, Motion.swipeActivate],
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || Math.abs(e.translationX) < Motion.swipeActivate * 4) return;
      const next = Math.max(0, Math.min(count - 1, page + (e.translationX < 0 ? 1 : -1)));
      if (next !== page) scheduleOnRN(onChange, next);
    },
  });
  return (
    <View style={styles.stack}>
      <GestureDetector gesture={swipe}>
        <View>{children}</View>
      </GestureDetector>
      <View style={styles.dots}>
        {Array.from({ length: count }, (_, i) => (
          <PressableScale key={i} accessibilityRole="button" accessibilityLabel={`Seite ${i + 1} von ${count}`}
            accessibilityState={{ selected: i === page }} onPress={() => onChange(i)} style={styles.target}>
            <View style={[styles.dot, { backgroundColor: i === page ? colors.accent : colors.handle }]} />
          </PressableScale>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Space.xs },
  dots: { flexDirection: 'row', justifyContent: 'center' },
  target: { width: Space.xl, height: Space.lg, alignItems: 'center', justifyContent: 'center' },
  dot: { width: Space.xs, height: Space.xs, borderRadius: Radii.pill },
});
