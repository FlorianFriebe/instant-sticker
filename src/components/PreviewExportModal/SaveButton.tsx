import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Check } from '../../icons';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { glide, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, Space } from '../../theme';

const HEIGHT = 52;

interface SaveButtonProps {
  /** Saving runs (or the result is shown); the button stays a ring meanwhile. */
  busy: boolean;
  onSave: () => void | Promise<void>;
}

/**
 * "Sticker speichern" (U1): on tap the pill narrows into a round progress ring
 * while saving starts immediately; when saving stops without a result (pack full,
 * too large, error) it widens back into the button.
 */
export function SaveButton({ busy, onSave }: SaveButtonProps) {
  const { colors } = useTheme();
  const [fullWidth, setFullWidth] = useState(0);
  const [starting, setStarting] = useState(false);
  const startLock = useRef(false);
  const p = useSharedValue(0);

  useEffect(() => {
    if (!busy && !starting) p.set(glide(0));
  }, [busy, starting, p]);

  const start = async () => {
    if (busy || startLock.current) return;
    startLock.current = true;
    setStarting(true);
    p.set(withTiming(1, { duration: Motion.saveMorphMs, easing: Easing.out(Easing.cubic) }));
    try {
      // Animation callbacks are not a reliable trigger for a domain action.
      await onSave();
    } finally {
      startLock.current = false;
      setStarting(false);
    }
  };

  const pillStyle = useAnimatedStyle(() => ({
    width: fullWidth > 0 ? fullWidth - (fullWidth - HEIGHT) * p.get() : '100%',
  }));
  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, p.get() * 2) }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, p.get() * 2 - 1) }));

  const onLayout = (e: LayoutChangeEvent) => setFullWidth(e.nativeEvent.layout.width);
  const ringOnly = busy || starting;

  return (
    <View style={styles.slot} onLayout={onLayout}>
      <Animated.View style={pillStyle}>
        <PressableScale
          onPress={start}
          disabled={ringOnly}
          pressedScale={Motion.pressScaleDeep}
          accessibilityRole="button"
          accessibilityLabel="Sticker speichern"
          accessibilityState={{ busy: ringOnly }}
          style={[styles.pill, { backgroundColor: colors.accent }]}
        >
          <Animated.View style={[styles.row, labelStyle]}>
            <Check size={20} color={colors.accentOn} weight="bold" />
            <Text numberOfLines={1} style={[styles.label, { color: colors.accentOn }]}>
              Sticker speichern
            </Text>
          </Animated.View>
          <Animated.View style={[styles.ring, ringStyle]} pointerEvents="none">
            <ActivityIndicator color={colors.accentOn} size="small" />
          </Animated.View>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: 'center' },
  pill: {
    height: HEIGHT,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.lg },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  ring: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
