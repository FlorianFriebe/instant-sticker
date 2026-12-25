/**
 * What shows while recording (#419): time, the track that fills up in the time the sticker lasts, and
 * "Verwerfen | Freihändig" in one line (hands-free only "Verwerfen"). The microphone (HoldMic) lies over its right side.
 */
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle } from 'react-native-reanimated';
import { CaretLeft, CaretUp, Trash } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Motion, Radii, SoundLayout, Space } from '../../../theme';
import { Text } from '../../ui/Text';
import { recordRoom, recordTrack, seconds } from './recordMath';
import type { HoldToRecord } from './useHoldToRecord';

interface RecordSurfaceProps {
  hold: HoldToRecord;
  stickerMs: number;
  /** Room the microphone needs at the right. */
  micWidth: number;
}

const ICON = 13;

export function RecordSurface({ hold, stickerMs, micWidth }: RecordSurfaceProps) {
  const { colors } = useTheme();
  const { rec, dragX, dragY } = hold;
  const { bars, inSticker } = recordTrack(rec.samples, rec.elapsedMs, stickerMs, SoundLayout.trackBars);
  const longer = rec.elapsedMs > stickerMs;
  const locked = rec.phase === 'locked';
  const holding = rec.phase === 'holding';
  // The word the finger moves towards grows with the way it has gone.
  const away = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.12 * Math.min(1, -dragX.get() / Motion.recordCancelPx) }] }));
  const up = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.12 * Math.min(1, -dragY.get() / Motion.recordLockPx) }] }));
  const word = [styles.word, { color: colors.textSecondary }];
  return (
    <Animated.View entering={FadeIn.duration(Motion.fadeMs)} style={[styles.surface, { backgroundColor: colors.control, paddingRight: micWidth + 2 * Space.lg }]}>
      <View style={styles.line}>
        <Text style={[styles.time, { color: colors.textPrimary }]}>{seconds(rec.elapsedMs)}</Text>
        <Text numberOfLines={1} style={word}>{recordRoom(rec.elapsedMs, stickerMs)}</Text>
      </View>
      <View style={styles.track} accessibilityLabel="Tonspur der Aufnahme">
        {bars.map((level, i) => (
          <View key={i} style={[styles.bar, {
            height: level === null ? SoundLayout.waveBar : Math.max(SoundLayout.waveBar, level * SoundLayout.trackHeight),
            backgroundColor: level === null ? colors.handle : i < inSticker ? colors.accent : colors.textPrimary,
          }]} />
        ))}
        {longer ? (
          <View pointerEvents="none" testID="sticker-end"
            style={[styles.end, { left: `${(inSticker / bars.length) * 100}%`, backgroundColor: colors.textPrimary }]} />
        ) : null}
      </View>
      <View style={styles.line}>
        {locked ? (
          <PressableScale accessibilityRole="button" accessibilityLabel="Aufnahme verwerfen" hitSlop={Space.sm}
            onPress={rec.cancel} style={styles.hint}>
            <Trash size={ICON} color={colors.danger} weight="bold" />
            <Text style={[styles.word, { color: colors.danger }]}>Verwerfen</Text>
          </PressableScale>
        ) : (
          <Animated.View style={[styles.hint, away, holding ? null : styles.done]}>
            <CaretLeft size={ICON} color={colors.textSecondary} weight="bold" />
            <Text style={word}>Verwerfen</Text>
          </Animated.View>
        )}
        {holding ? (
          <Animated.View style={[styles.hint, up]}>
            <CaretUp size={ICON} color={colors.textSecondary} weight="bold" />
            <Text style={word}>Freihändig</Text>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  surface: { flex: 1, borderRadius: Radii.control, paddingLeft: Space.lg, paddingVertical: Space.md, justifyContent: 'space-between' },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Control.gap },
  time: { fontFamily: Fonts.bold, fontSize: FontSize.lg, fontVariant: ['tabular-nums'] },
  word: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
  hint: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  /** Keeps its room, so nothing jumps while the recording is saved. */
  done: { opacity: 0 },
  track: { height: SoundLayout.trackHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { width: SoundLayout.waveBar, borderRadius: Radii.hair },
  end: { position: 'absolute', top: -Space.xs, bottom: -Space.xs, width: SoundLayout.waveGap },
});
