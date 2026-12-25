/**
 * The recorder of "Trimmen → Ton" (#419). The microphone (HoldMic) lies over its middle, the buttons
 * beside it never move: left the file, then the trash; right hands-free, then listening. A finished
 * recording stays here until "Übernehmen" or "Löschen".
 */
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Check, FileAudio, Lock, Play, Trash } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Motion, Radii, SoundLayout, Space } from '../../../theme';
import { Text } from '../../ui/Text';
import { recordRoom, recordTrack, seconds, type RecordPhase } from './recordMath';
import { SideButton } from './SideButton';
import { SlideArrows } from './SlideArrows';
import type { HoldToRecord } from './useHoldToRecord';

interface RecordSurfaceProps {
  hold: HoldToRecord;
  /** A finished recording waits for "Übernehmen" or "Löschen". */
  reviewing: boolean;
  stickerMs: number;
  /** Size of the round buttons and their distance from the middle. */
  sideSize: number;
  reach: number;
  /** The line on which the microphone and the buttons are centred. */
  middle: number;
  /** Shown for a moment in place of the title, for example without permission for the microphone. */
  hint: string | null;
  onFile: () => void;
  onDelete: () => void;
  onListen: () => void;
  onKeep: () => void;
}

const ICON = 22;

export function RecordSurface(p: RecordSurfaceProps) {
  const { colors } = useTheme();
  const { rec, zone } = p.hold;
  const stage: RecordPhase | 'review' = p.reviewing ? 'review' : rec.phase;
  const icon = { size: ICON, weight: 'bold' } as const;
  const side = { size: p.sideSize, middle: p.middle, disabled: stage === 'saving' };
  return (
    <View style={[styles.surface, { backgroundColor: colors.control }]}>
      {stage === 'idle' ? (
        <View style={[styles.line, styles.middle]}>
          <Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[styles.title, { color: colors.textPrimary }]}>
            {p.hint ?? 'Gedrückt halten und sprechen'}
          </Text>
        </View>
      ) : <TimeLine hold={p.hold} stickerMs={p.stickerMs} />}

      {stage === 'idle' ? (
        <SideButton {...side} offset={-p.reach} label="Datei" accessibilityLabel="Ton aus einer Datei" onPress={p.onFile}
          icon={(color) => <FileAudio {...icon} color={color} />} />
      ) : (
        <SideButton {...side} offset={-p.reach} label="Löschen" covered={zone === 'cancel'} onPress={stage === 'review' ? p.onDelete : rec.cancel}
          accessibilityLabel={stage === 'review' ? 'Aufnahme löschen' : 'Aufnahme verwerfen'}
          icon={(color) => <Trash {...icon} color={color} />} />
      )}
      {stage === 'review' ? (
        <SideButton {...side} offset={p.reach} label="Anhören" accessibilityLabel="Aufnahme anhören" onPress={p.onListen}
          icon={(color) => <Play {...icon} weight="fill" color={color} />} />
      ) : (
        <SideButton {...side} offset={p.reach} label="Freihändig" covered={zone === 'lock'} accessibilityLabel="Freihändig aufnehmen" selected={stage === 'locked'}
          onPress={() => { if (stage === 'idle') p.hold.startHandsFree(); }} icon={(color) => <Lock {...icon} color={color} />} />
      )}

      {stage === 'holding' ? (
        <View pointerEvents="none" style={styles.between}>
          {zone === 'hold' ? (
            <View style={[styles.arrows, { width: 2 * p.reach - p.sideSize }]}>
              <SlideArrows to="left" />
              <SlideArrows to="right" />
            </View>
          ) : (
            <Text numberOfLines={2} style={[styles.title, styles.release, zone === 'cancel' ? styles.toRight : styles.toLeft,
              { width: 2 * p.reach - 1.6 * p.sideSize - Space.lg, color: colors.textPrimary }]}>{zone === 'cancel' ? 'Loslassen löscht' : 'Loslassen: läuft weiter'}</Text>
          )}
        </View>
      ) : null}
      {stage === 'review' ? (
        <View pointerEvents="box-none" style={styles.between}>
          <Animated.View entering={FadeIn.duration(Motion.fadeMs)}>
            <PressableScale accessibilityRole="button" accessibilityLabel="Aufnahme übernehmen" onPress={p.onKeep}
              style={[styles.keep, { height: p.sideSize, width: 2 * p.reach - p.sideSize - 2 * Space.md, backgroundColor: colors.accent }]}>
              <Check size={ICON} color={colors.accentOn} weight="bold" />
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.keepText, { color: colors.accentOn }]}>Übernehmen</Text>
            </PressableScale>
          </Animated.View>
        </View>
      ) : null}
    </View>
  );
}

/** Time, the track that fills up in the time the sticker lasts, and how much room is left. */
function TimeLine({ hold: { rec }, stickerMs }: Pick<RecordSurfaceProps, 'hold' | 'stickerMs'>) {
  const { colors } = useTheme();
  const { bars, inSticker } = recordTrack(rec.samples, rec.elapsedMs, stickerMs, SoundLayout.trackBars);
  return (
    <Animated.View entering={FadeIn.duration(Motion.fadeMs)} style={styles.line}>
      <Text style={[styles.time, { color: colors.textPrimary }]}>{seconds(rec.elapsedMs)}</Text>
      <View style={styles.track} accessibilityLabel="Tonspur der Aufnahme">
        {bars.map((level, i) => (
          <View key={i} style={[styles.bar, {
            height: level === null ? SoundLayout.waveGap : Math.max(SoundLayout.waveGap, level * SoundLayout.waveHeight),
            backgroundColor: level === null ? colors.handle : i < inSticker ? colors.accent : colors.textPrimary,
          }]} />
        ))}
        {rec.elapsedMs > stickerMs ? (
          <View pointerEvents="none" testID="sticker-end"
            style={[styles.end, { left: `${(inSticker / bars.length) * 100}%`, backgroundColor: colors.textPrimary }]} />
        ) : null}
      </View>
      <Text numberOfLines={1} style={[styles.word, { color: colors.textSecondary }]}>{recordRoom(rec.elapsedMs, stickerMs)}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  surface: { flex: 1, borderRadius: Radii.control },
  line: { height: SoundLayout.recordLine, flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingHorizontal: Space.lg },
  middle: { justifyContent: 'center' },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  release: { textAlign: 'center' },
  toRight: { marginLeft: Space.lg },
  toLeft: { marginRight: Space.lg },
  time: { fontFamily: Fonts.bold, fontSize: FontSize.md, fontVariant: ['tabular-nums'] },
  word: { fontFamily: Fonts.medium, fontSize: FontSize.xs, fontVariant: ['tabular-nums'] },
  track: { flex: 1, height: SoundLayout.waveHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { width: SoundLayout.waveGap, borderRadius: Radii.hair },
  end: { position: 'absolute', top: 0, bottom: 0, width: SoundLayout.waveGap },
  /** As high as the microphone, so everything in it is level with its middle. */
  between: {
    position: 'absolute', left: 0, right: 0, top: SoundLayout.recordLine, bottom: SoundLayout.recordBottom,
    alignItems: 'center', justifyContent: 'center',
  },
  arrows: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: Space.xs },
  keep: { borderRadius: Radii.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.xs, paddingHorizontal: Space.sm },
  keepText: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.md },
});
