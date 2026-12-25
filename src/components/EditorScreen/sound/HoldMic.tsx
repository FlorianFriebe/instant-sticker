/** The microphone of "Trimmen → Ton" (#419): big in the middle of the recorder, or a small button beside the finished sound. */
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { Lock, Microphone, Stop, Trash } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Motion, Radii } from '../../../theme';
import type { MicPlace, Rect } from './ownSoundLayout';
import type { HoldToRecord } from './useHoldToRecord';

interface HoldMicProps {
  hold: HoldToRecord;
  place: MicPlace;
  rect: Rect;
}

const ICON = 16;
const BIG_ICON = 34;

export function HoldMic({ hold, place, rect }: HoldMicProps) {
  const { colors } = useTheme();
  const { rec, dragX, zone } = hold;
  const recording = rec.phase !== 'idle';
  const still = useReducedMotion();
  const { level } = rec;
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: dragX.get() }] }));
  // The ring breathes with the voice; it moves along with the finger.
  const voice = useAnimatedStyle(() => ({
    transform: [{ translateX: dragX.get() }, { scale: 1 + (still ? 0 : Motion.recordRing * level.get()) }],
  }));
  const [back, front, Icon] = zone === 'cancel' ? [colors.danger, colors.sheet, Trash]
    : zone === 'lock' ? [colors.controlOn, colors.controlOnText, Lock]
      : [colors.accent, colors.accentOn, Microphone];
  // Pressed as a small button, it grows into the middle; there it already has its size.
  const grow = still ? FadeIn.duration(Motion.fadeMs) : ZoomIn.duration(Motion.quickGlideMs);
  return (
    <>
      {recording ? (
        <Animated.View pointerEvents="none" style={[styles.mic, styles.ring, rect, { backgroundColor: back }, voice]} />
      ) : null}
      <View
        style={[styles.mic, rect]}
        accessible accessibilityRole="button" accessibilityHint="Tippen nimmt freihändig auf, Halten nur solange du hältst"
        accessibilityLabel={place === 'ready' ? 'Neu aufnehmen' : 'Aufnehmen'}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={hold.grant} onResponderMove={hold.move} onResponderRelease={hold.release} onResponderTerminate={hold.interrupted}
      >
        {place === 'big' ? (
          <Animated.View pointerEvents="none" style={[styles.fill, follow]}>
            <Animated.View entering={recording ? grow : undefined} style={[styles.big, { backgroundColor: back }]}>
              <Icon size={BIG_ICON} color={front} weight="fill" />
            </Animated.View>
          </Animated.View>
        ) : (
          <View pointerEvents="none" style={[styles.small, { backgroundColor: colors.control }]}>
            <Microphone size={ICON} color={colors.accent} weight="bold" />
          </View>
        )}
      </View>
      {rec.phase === 'locked' ? (
        <PressableScale accessibilityRole="button" accessibilityLabel="Aufnahme beenden" onPress={rec.stop}
          style={[styles.mic, styles.stop, rect, { backgroundColor: colors.accent }]}>
          <Stop size={BIG_ICON} color={colors.accentOn} weight="fill" />
        </PressableScale>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  mic: { position: 'absolute' },
  fill: { flex: 1 },
  ring: { borderRadius: Radii.pill, opacity: 0.25 },
  big: { flex: 1, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  stop: { borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  small: { flex: 1, borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center' },
});
