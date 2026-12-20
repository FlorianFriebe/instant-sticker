/**
 * The sound part of the button row (#344, #345): Aus · Original · Datei · Aufnahme · ⋯; while the
 * mic is held the row turns into the red recording bar (timer, bouncing wave, "‹ Weg"), locked it
 * shows trash and stop, and after a recording the mini-player (▶, wave, length, trash).
 */
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, Pressable, StyleSheet, View } from 'react-native';
import { CaretLeft, CaretUp, DotsThree, LockSimple, Microphone, Play, Stop, Trash } from '../../../icons';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, SoundLayout } from '../../../theme';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { recordTime } from './recordMath';
import { SoundSources } from './SoundSources';
import { useRecorder } from './useRecorder';
import type { SoundSource, StickerSound } from './useStickerSound';

interface SoundRowProps {
  sound: StickerSound;
  /** Video: "Original" is offered. */
  animated: boolean;
  onOpenExtras?: () => void;
}

const ICON = 16;
const UNDO_MS = 4000;
const HINT_MS = 2200;

/** A few bars of [values] (0..1), as wide as the room allows. */
function MiniWave({ values, color, bounce }: { values: number[]; color: string; bounce?: boolean }) {
  return (
    <View style={styles.wave} pointerEvents="none">
      {values.map((v, i) => (
        <View key={i} style={[styles.waveBar, { backgroundColor: color, height: Math.max(3, (bounce ? 0.25 + v * 0.75 : v) * SoundLayout.waveHeight) }]} />
      ))}
    </View>
  );
}

/** Every [n]-th peak, so the mini-player wave fits. */
function fewPeaks(peaks: number[], n: number): number[] {
  if (peaks.length <= n) return peaks;
  return Array.from({ length: n }, (_, i) => peaks[Math.floor((i * peaks.length) / n)] ?? 0);
}

export function SoundRow({ sound, animated, onOpenExtras }: SoundRowProps) {
  const { colors } = useTheme();
  const [hint, setHint] = useState<string | null>(null);
  /** After the trash: the source to go back to with "Rückgängig". */
  const [undo, setUndo] = useState<{ uri: string } | null>(null);
  const [lastRecording, setLastRecording] = useState<string | null>(null);
  const before = useRef<SoundSource>('off');
  const rec = useRecorder({
    onRecorded: (uri) => {
      setLastRecording(uri);
      void sound.choose('recording', uri);
    },
    onHint: setHint,
  });
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(null), HINT_MS);
    return () => clearTimeout(t);
  }, [hint]);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(t);
  }, [undo]);

  const start = useRef({ x: 0, y: 0 });
  const grant = (e: GestureResponderEvent) => {
    start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    if (sound.source !== 'recording') before.current = sound.source;
    setUndo(null);
    void rec.press();
  };
  const move = (e: GestureResponderEvent) =>
    rec.move(e.nativeEvent.pageX - start.current.x, e.nativeEvent.pageY - start.current.y);

  const trash = () => {
    haptic('snap');
    if (lastRecording) setUndo({ uri: lastRecording });
    void sound.choose(before.current === 'recording' ? 'off' : before.current);
  };

  const recording = rec.phase !== 'idle';
  const mic = (
    <View
      style={[styles.mic, { backgroundColor: recording ? colors.accent : colors.control }]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={sound.source === 'recording' ? 'Neu aufnehmen (gedrückt halten)' : 'Aufnehmen (gedrückt halten)'}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={grant}
      onResponderMove={move}
      onResponderRelease={rec.release}
      onResponderTerminate={rec.release}
    >
      <Microphone size={ICON} color={recording ? colors.accentOn : colors.accent} weight="bold" />
      {rec.phase === 'holding' ? (
        <>
          <View pointerEvents="none" style={[styles.lock, { backgroundColor: colors.card, transform: [{ translateY: Math.min(0, rec.drag.dy / 3) }] }]}>
            <LockSimple size={14} color={colors.textSecondary} weight="bold" />
            <CaretUp size={12} color={colors.textSecondary} weight="bold" />
          </View>
          <View pointerEvents="none" style={[styles.big, { backgroundColor: colors.accent, transform: [{ translateX: Math.min(0, rec.drag.dx) }] }]}>
            <Microphone size={26} color={colors.accentOn} weight="bold" />
          </View>
        </>
      ) : null}
    </View>
  );

  let body: React.ReactNode;
  if (recording) {
    body = (
      <View style={[styles.bar, { backgroundColor: colors.dangerSurface }]}>
        <View style={[styles.dot, { backgroundColor: colors.danger }]} />
        <Text style={[styles.time, { color: colors.textPrimary }]}>{recordTime(rec.elapsedMs)}</Text>
        <MiniWave values={rec.levels} color={colors.danger} bounce />
        {rec.phase === 'holding' ? (
          <View style={[styles.away, { opacity: 1 - Math.min(0.7, Math.max(0, -rec.drag.dx) / 120) }]}>
            <CaretLeft size={12} color={colors.textSecondary} weight="bold" />
            <Text style={[styles.awayText, { color: colors.textSecondary }]}>Weg</Text>
          </View>
        ) : (
          <>
            <Pressable onPress={rec.cancel} accessibilityRole="button" accessibilityLabel="Aufnahme verwerfen" hitSlop={8} style={styles.barIcon}>
              <Trash size={ICON} color={colors.danger} weight="bold" />
            </Pressable>
            <Pressable onPress={rec.stop} accessibilityRole="button" accessibilityLabel="Aufnahme beenden" hitSlop={8} style={styles.barIcon}>
              <Stop size={ICON} color={colors.textPrimary} weight="fill" />
            </Pressable>
          </>
        )}
      </View>
    );
  } else if (hint) {
    body = (
      <View style={[styles.bar, { backgroundColor: colors.control }]}>
        <Text numberOfLines={2} style={[styles.hint, { color: colors.textSecondary }]}>{hint}</Text>
      </View>
    );
  } else if (undo) {
    body = (
      <Pressable style={[styles.bar, { backgroundColor: colors.inverse }]} accessibilityRole="button"
        onPress={() => { setUndo(null); void sound.choose('recording', undo.uri); }}>
        <Text style={[styles.hint, { color: colors.inverseText }]}>Gelöscht · </Text>
        <Text style={[styles.undo, { color: colors.accentText }]}>Rückgängig</Text>
      </Pressable>
    );
  } else if (sound.source === 'recording') {
    body = (
      <View style={[styles.bar, { backgroundColor: colors.control }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Aufnahme anhören" hitSlop={6} style={[styles.play, { backgroundColor: colors.card }]}
          onPress={() => { if (lastRecording) void WaStickerBridge.playSoundPreview(lastRecording, false, 1).catch(() => {}); }}>
          <Play size={12} color={colors.textPrimary} weight="fill" />
        </Pressable>
        <MiniWave values={fewPeaks(sound.info?.peaks ?? [], 14)} color={colors.accent} />
        <Text style={[styles.time, { color: colors.textPrimary }]}>{recordTime(sound.info?.durationMs ?? 0)}</Text>
        <Pressable onPress={trash} accessibilityRole="button" accessibilityLabel="Aufnahme löschen" hitSlop={8} style={styles.barIcon}>
          <Trash size={ICON} color={colors.danger} weight="bold" />
        </Pressable>
      </View>
    );
  } else {
    body = <SoundSources sound={sound} animated={animated} />;
  }

  return (
    <>
      {body}
      {mic}
      <EditorButton accessibilityLabel="Ton-Einstellungen" disabled={!onOpenExtras || sound.source === 'off' || recording}
        icon={(c) => <DotsThree size={ICON} color={c} weight="bold" />} onPress={onOpenExtras} />
    </>
  );
}

const styles = StyleSheet.create({
  mic: { flex: 1, height: Control.height, borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center' },
  big: {
    position: 'absolute', width: SoundLayout.bigMic, height: SoundLayout.bigMic, borderRadius: Radii.pill,
    alignItems: 'center', justifyContent: 'center', top: (Control.height - SoundLayout.bigMic) / 2,
  },
  lock: {
    position: 'absolute', bottom: Control.height + SoundLayout.lockLift, width: SoundLayout.lockWidth, paddingVertical: Space.xs,
    borderRadius: Radii.pill, alignItems: 'center', gap: Space.xxs,
  },
  bar: { flex: 3, height: Control.height, borderRadius: Radii.control, flexDirection: 'row', alignItems: 'center', gap: Space.xs, paddingHorizontal: Space.sm },
  dot: { width: Space.sm, height: Space.sm, borderRadius: Radii.pill },
  time: { fontFamily: Fonts.semibold, fontSize: FontSize.xs, fontVariant: ['tabular-nums'] },
  wave: { flex: 1, height: SoundLayout.waveHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SoundLayout.waveGap, overflow: 'hidden' },
  waveBar: { width: SoundLayout.waveBar, borderRadius: Radii.hair },
  away: { flexDirection: 'row', alignItems: 'center' },
  awayText: { fontFamily: Fonts.medium, fontSize: FontSize.xs },
  barIcon: { paddingHorizontal: Space.xxs },
  hint: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: FontSize.xs },
  undo: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  play: { width: SoundLayout.play, height: SoundLayout.play, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
});
