/** The microphone of "Trimmen → Ton" (#419): a tile, a big round button while recording, or a small button. */
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Microphone, Stop } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Radii, SoundLayout } from '../../../theme';
import type { MicPlace, Rect } from './ownSoundLayout';
import { TileFace } from './TileFace';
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
  const { rec, dragX, dragY } = hold;
  const recording = place === 'recording';
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: dragX.get() }, { translateY: dragY.get() }] }));
  return (
    <>
      <View
        style={[styles.mic, rect]}
        accessible accessibilityRole="button"
        accessibilityLabel={place === 'ready' ? 'Neu aufnehmen (gedrückt halten)' : 'Aufnehmen (gedrückt halten)'}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
        onResponderGrant={hold.grant} onResponderMove={hold.move} onResponderRelease={hold.release} onResponderTerminate={hold.release}
      >
        {recording ? (
          <Animated.View pointerEvents="none" style={[styles.big, { backgroundColor: colors.accent }, follow]}>
            <Microphone size={BIG_ICON} color={colors.accentOn} weight="fill" />
          </Animated.View>
        ) : place === 'tiles' ? (
          <TileFace title="Aufnehmen" hint="Halten" color={colors.accent}
            icon={<Microphone size={SoundLayout.tileIcon / 2} color={colors.accentOn} weight="fill" />} />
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
  big: { flex: 1, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  stop: { borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  small: { flex: 1, borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center' },
});
