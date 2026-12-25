/**
 * The sound part of the button row (#344, #345): Aus · Original · Datei · Aufnahme · ⋯; while the
 * mic is held the row turns into the red recording bar (timer, bouncing wave, "‹ Weg"), locked it
 * shows trash and stop, and after a recording the mini-player (▶, wave, length, trash).
 */
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { CaretLeft, CaretUp, DotsThree, LockSimple, Microphone, Play, Stop, Trash } from '../../../icons';
import { haptic, quickGlide } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Motion, Radii, Space, SoundLayout } from '../../../theme';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { recordGesture, recordTime, type RecordPhase } from './recordMath';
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
const WAVE_MS = 85;
const LOCK_HOLD_MS = 90;

/** Single bar in MiniWave: fixed hook count per bar, animated smoothly on the UI thread. */
function WaveBar({ value, color, bounce }: { value: number; color: string; bounce?: boolean }) {
  const reduceMotion = useReducedMotion();
  const target = Math.max(3, (bounce ? 0.25 + value * 0.75 : value) * SoundLayout.waveHeight);
  const height = useSharedValue(target);
  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(height);
      height.set(target);
      return;
    }
    height.set(withTiming(target, { duration: WAVE_MS }));
  }, [target, reduceMotion, height]);
  const animStyle = useAnimatedStyle(() => ({ height: height.get() }));
  return <Animated.View style={[styles.waveBar, { backgroundColor: color }, animStyle]} />;
}

function MiniWave({ values, color, bounce }: { values: number[]; color: string; bounce?: boolean }) {
  return (
    <View style={styles.wave} pointerEvents="none">
      {values.map((v, i) => <WaveBar key={i} value={v} color={color} bounce={bounce} />)}
    </View>
  );
}

/** Trash icon with hinged lid that opens 0° -> -45° as the finger slides left toward cancel. */
function HoldingTrash({ dragX, color }: { dragX: SharedValue<number>; color: string }) {
  const reduceMotion = useReducedMotion();
  const wrapStyle = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, -dragX.get() / Motion.recordCancelPx));
    return { transform: [{ scale: reduceMotion ? 1 : 1 + Math.max(0, (p - 0.65) / 0.35) * 0.18 }] };
  });
  const lidStyle = useAnimatedStyle(() => {
    const deg = reduceMotion ? 0 : -45 * Math.min(1, Math.max(0, -dragX.get() / Motion.recordCancelPx));
    return { transform: [{ translateX: -6 }, { rotate: `${deg}deg` }, { translateX: 6 }] };
  });
  return (
    <Animated.View style={[styles.trashWrap, wrapStyle]} pointerEvents="none">
      <Animated.View style={lidStyle}>
        <Svg width={14} height={4} viewBox="0 0 14 4">
          <Path d="M4.5 1.5V0.75C4.5 0.34 4.84 0 5.25 0H8.75C9.16 0 9.5 0.34 9.5 0.75V1.5" stroke={color} strokeWidth={1.3} fill="none" />
          <Rect x={1} y={1.5} width={12} height={1.6} rx={0.8} fill={color} />
        </Svg>
      </Animated.View>
      <Svg width={14} height={11} viewBox="0 0 14 11">
        <Path d="M2.5 0.5H11.5L10.7 9.6C10.65 10.1 10.22 10.5 9.7 10.5H4.3C3.78 10.5 3.35 10.1 3.3 9.6L2.5 0.5Z" stroke={color} strokeWidth={1.3} fill="none" />
        <Rect x={5} y={3} width={1.2} height={5} rx={0.6} fill={color} />
        <Rect x={7.8} y={3} width={1.2} height={5} rx={0.6} fill={color} />
      </Svg>
    </Animated.View>
  );
}

function fewPeaks(peaks: number[], n: number): number[] {
  if (peaks.length <= n) return peaks;
  return Array.from({ length: n }, (_, i) => peaks[Math.floor((i * peaks.length) / n)] ?? 0);
}

export function SoundRow({ sound, animated, onOpenExtras }: SoundRowProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const [hint, setHint] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ uri: string } | null>(null);
  const [lastRecording, setLastRecording] = useState<string | null>(null);
  const before = useRef<SoundSource>('off');
  const rec = useRecorder({
    onRecorded: (uri) => { setLastRecording(uri); void sound.choose('recording', uri); },
    onHint: setHint,
  });

  const [lockState, setLockState] = useState<{ phase: RecordPhase; closing: boolean }>({ phase: rec.phase, closing: false });
  if (rec.phase !== lockState.phase) {
    setLockState({ phase: rec.phase, closing: rec.phase === 'locked' && lockState.phase === 'holding' && !reduceMotion });
  }
  const lockClosing = lockState.closing;

  const phaseRef = useRef<RecordPhase>(rec.phase);
  const prevPhaseRef = useRef<RecordPhase>(rec.phase);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const lockOpacity = useSharedValue(1);
  const lockClickScale = useSharedValue(1);
  const lockTint = useSharedValue(0);
  const lastGesture = useRef<'hold' | 'cancel' | 'lock'>('hold');
  const start = useRef({ x: 0, y: 0 });

  const finishLockClose = useCallback(() => {
    if (phaseRef.current !== 'holding') setLockState((s) => (s.closing ? { ...s, closing: false } : s));
  }, []);

  useEffect(() => {
    phaseRef.current = rec.phase;
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = rec.phase;
    cancelAnimation(lockOpacity);
    cancelAnimation(lockClickScale);
    cancelAnimation(lockTint);
    if (rec.phase === 'holding') {
      lockOpacity.set(1);
      lockClickScale.set(1);
      lockTint.set(0);
    } else if (rec.phase === 'locked' && prev === 'holding' && !reduceMotion) {
      lockTint.set(1);
      lockClickScale.set(Motion.iconPulseScale);
      lockClickScale.set(withSpring(1, Motion.snap));
      lockOpacity.set(1);
      lockOpacity.set(withDelay(LOCK_HOLD_MS, quickGlide(0, (finished) => { 'worklet'; if (finished) scheduleOnRN(finishLockClose); })));
    } else {
      dragX.set(0);
      dragY.set(0);
    }
  }, [rec.phase, reduceMotion, dragX, dragY, lockOpacity, lockClickScale, lockTint, finishLockClose]);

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

  const grant = (e: GestureResponderEvent) => {
    start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    lastGesture.current = 'hold';
    cancelAnimation(dragX);
    cancelAnimation(dragY);
    dragX.set(0);
    dragY.set(0);
    if (sound.source !== 'recording') before.current = sound.source;
    setUndo(null);
    void rec.press();
  };
  const move = (e: GestureResponderEvent) => {
    if (lastGesture.current !== 'hold') return;
    const dx = e.nativeEvent.pageX - start.current.x;
    const dy = e.nativeEvent.pageY - start.current.y;
    dragX.set(dx);
    dragY.set(dy);
    const next = recordGesture(dx, dy);
    if (next !== 'hold') {
      lastGesture.current = next;
      rec.move(dx, dy);
    }
  };
  const trash = () => {
    haptic('snap');
    if (lastRecording) setUndo({ uri: lastRecording });
    void sound.choose(before.current === 'recording' ? 'off' : before.current);
  };

  const bigMicStyle = useAnimatedStyle(() => ({ transform: [{ translateX: Math.min(0, dragX.get()) }] }));
  const awayStyle = useAnimatedStyle(() => ({ opacity: reduceMotion ? 1 : 1 - Math.min(1, Math.max(0, -dragX.get() / Motion.recordCancelPx)) }));
  const lockStyle = useAnimatedStyle(() => {
    const clampedY = Math.min(0, Math.max(-Motion.recordLockPx, dragY.get()));
    const p = Math.min(1, Math.max(0, -clampedY / Motion.recordLockPx));
    return { opacity: lockOpacity.get(), transform: [{ translateY: reduceMotion ? 0 : clampedY }, { scale: reduceMotion ? 1 : (1 + p * 0.14) * lockClickScale.get() }] };
  });
  const lockAccentStyle = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, -Math.min(0, Math.max(-Motion.recordLockPx, dragY.get())) / Motion.recordLockPx));
    return { opacity: Math.max(lockTint.get(), p) };
  });

  const recording = rec.phase !== 'idle';
  const mic = (
    <View
      style={[styles.mic, { backgroundColor: recording ? colors.accent : colors.control }]}
      accessible accessibilityRole="button"
      accessibilityLabel={sound.source === 'recording' ? 'Neu aufnehmen (gedrückt halten)' : 'Aufnehmen (gedrückt halten)'}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
      onResponderGrant={grant} onResponderMove={move} onResponderRelease={rec.release} onResponderTerminate={rec.release}
    >
      <Microphone size={ICON} color={recording ? colors.accentOn : colors.accent} weight="bold" />
      {rec.phase === 'holding' || lockClosing ? (
        <Animated.View pointerEvents="none" style={[styles.lock, { backgroundColor: colors.card }, lockStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.lockFill, { backgroundColor: colors.accent }, lockAccentStyle]} />
          <LockSimple size={14} color={colors.textSecondary} weight="bold" />
          <CaretUp size={12} color={colors.textSecondary} weight="bold" />
          <Animated.View style={[styles.lockOverlay, lockAccentStyle]}>
            <LockSimple size={14} color={colors.accentOn} weight="bold" />
            <CaretUp size={12} color={colors.accentOn} weight="bold" />
          </Animated.View>
        </Animated.View>
      ) : null}
      {rec.phase === 'holding' ? (
        <Animated.View pointerEvents="none" style={[styles.big, { backgroundColor: colors.accent }, bigMicStyle]}>
          <Microphone size={26} color={colors.accentOn} weight="bold" />
        </Animated.View>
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
          <View style={styles.awayGroup}>
            <HoldingTrash dragX={dragX} color={colors.danger} />
            <Animated.View style={[styles.away, awayStyle]}>
              <CaretLeft size={12} color={colors.textSecondary} weight="bold" />
              <Text style={[styles.awayText, { color: colors.textSecondary }]}>Weg</Text>
            </Animated.View>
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
    body = <View style={[styles.bar, { backgroundColor: colors.control }]}><Text numberOfLines={2} style={[styles.hint, { color: colors.textSecondary }]}>{hint}</Text></View>;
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
      {onOpenExtras ? <EditorButton accessibilityLabel="Ton-Einstellungen" disabled={sound.source === 'off' || recording}
        icon={(c) => <DotsThree size={ICON} color={c} weight="bold" />} onPress={onOpenExtras} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  mic: { flex: 1, height: Control.height, borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center' },
  big: { position: 'absolute', width: SoundLayout.bigMic, height: SoundLayout.bigMic, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center', top: (Control.height - SoundLayout.bigMic) / 2 },
  lock: { position: 'absolute', bottom: Control.height + SoundLayout.lockLift, width: SoundLayout.lockWidth, paddingVertical: Space.xs, borderRadius: Radii.pill, alignItems: 'center', gap: Space.xxs, overflow: 'hidden' },
  lockFill: { borderRadius: Radii.pill },
  lockOverlay: { position: 'absolute', top: Space.xs, alignItems: 'center', gap: Space.xxs },
  bar: { flex: 3, height: Control.height, borderRadius: Radii.control, flexDirection: 'row', alignItems: 'center', gap: Space.xs, paddingHorizontal: Space.sm },
  dot: { width: Space.sm, height: Space.sm, borderRadius: Radii.pill },
  time: { fontFamily: Fonts.semibold, fontSize: FontSize.xs, fontVariant: ['tabular-nums'] },
  wave: { flex: 1, height: SoundLayout.waveHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SoundLayout.waveGap, overflow: 'hidden' },
  waveBar: { width: SoundLayout.waveBar, borderRadius: Radii.hair },
  trashWrap: { alignItems: 'center', justifyContent: 'center' },
  awayGroup: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  away: { flexDirection: 'row', alignItems: 'center' },
  awayText: { fontFamily: Fonts.medium, fontSize: FontSize.xs },
  barIcon: { paddingHorizontal: Space.xxs },
  hint: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: FontSize.xs },
  undo: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  play: { width: SoundLayout.play, height: SoundLayout.play, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
});
