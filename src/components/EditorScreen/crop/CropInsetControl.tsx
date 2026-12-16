/** Pixel stepper at the bottom of the crop canvas, with hold-to-repeat and double-tap reset. */
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { Minus, Plus } from '../../../icons';
import { haptic, PressableScale } from '../../../motion';
import { Colors, Control, Fonts, FontSize, Motion, Radii, Space } from '../../../theme';
import { Text } from '../../ui/Text';

interface CropInsetControlProps {
  pixels: number;
  canShrink: boolean;
  canGrow: boolean;
  step: (by: -1 | 1) => boolean;
  reset: () => void;
}

const ICON = 18;

export function CropInsetControl({ pixels, canShrink, canGrow, step, reset }: CropInsetControlProps) {
  const latest = useRef(step);
  useEffect(() => { latest.current = step; }, [step]);
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (repeat.current !== null) clearInterval(repeat.current);
    repeat.current = null;
  };
  useEffect(() => stop, []);
  const move = (by: -1 | 1) => {
    if (latest.current(by)) haptic('tick');
    else stop();
  };
  const start = (by: -1 | 1) => {
    stop();
    move(by);
    repeat.current = setInterval(() => move(by), Motion.cropStepRepeatMs);
  };
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDelay: Motion.doubleTapMs,
    onActivate: () => {
      'worklet';
      scheduleOnRN(reset);
    },
  });
  const label = `Rand ${pixels > 0 ? '+' : ''}${pixels} px`;
  const button = (by: -1 | 1, Glyph: typeof Minus, enabled: boolean, name: string) => (
    <PressableScale accessibilityRole="button" accessibilityLabel={name} disabled={!enabled}
      style={[styles.step, !enabled && styles.disabled]} onPress={() => move(by)}
      delayLongPress={Motion.cropStepHoldMs} onLongPress={() => start(by)} onPressOut={stop}>
      <Glyph size={ICON} color={Colors.white} weight="bold" />
    </PressableScale>
  );

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <View style={styles.pill}>
        {button(-1, Minus, canShrink, 'Rand nach innen')}
        <GestureDetector gesture={doubleTap}>
          <View accessible accessibilityRole="button" accessibilityLabel={label}
            accessibilityHint="Zurück auf null" accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={reset}
            style={styles.value}>
            <Text style={styles.label}>{label}</Text>
          </View>
        </GestureDetector>
        {button(1, Plus, canGrow, 'Rand nach außen')}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', bottom: Space.sm, left: 0, right: 0, alignItems: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', borderRadius: Radii.pill, backgroundColor: Colors.overlay },
  step: { height: Control.height, width: Control.height, alignItems: 'center', justifyContent: 'center' },
  value: { minHeight: Control.height, paddingHorizontal: Space.sm, justifyContent: 'center' },
  label: { fontSize: FontSize.sm, fontFamily: Fonts.semibold, color: Colors.white },
  disabled: { opacity: 0.4 },
});
