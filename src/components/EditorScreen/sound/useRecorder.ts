/**
 * "Aufnahme" (#345): answers the finger at once. A short tap records hands-free, a longer press
 * records while it is held; left throws away, up lets go of the finger. Native calls run one after
 * the other, so a start that is still on its way can never leave the microphone open.
 */
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { Motion } from '../../../theme';
import { loudness, recordGesture, releaseMeans, type RecordPhase } from './recordMath';

const MAX_RECORD_MS = 60_000;

/** Level 0..1 at a time since the start. */
export interface LevelSample {
  ms: number;
  level: number;
}

export interface RecorderEvents {
  /** A kept recording (its file uri); the recorder stays on screen until it is taken over. */
  onRecorded: (uri: string) => Promise<void> | void;
  /** Only when there is no recording: not allowed, the microphone is taken, or it could not be read. */
  onProblem: (text: string) => void;
}

export function useRecorder({ onRecorded, onProblem }: RecorderEvents) {
  const [phase, setPhase] = useState<RecordPhase>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  /** Every level of the running recording. */
  const [samples, setSamples] = useState<LevelSample[]>([]);
  /** Level of this moment, for the ring around the microphone. */
  const level = useSharedValue(0);
  const phaseRef = useRef<RecordPhase>('idle');
  /** Counts presses: an answer that comes back for an older one is ignored. */
  const session = useRef(0);
  const pressedAt = useRef(0);
  /** Android's permission question is open; it also puts the app in the background. */
  const asking = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const set = (next: RecordPhase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const inOrder = <T,>(job: () => Promise<T>): Promise<T> => {
    const result = queue.current.then(job);
    queue.current = result.catch(() => {});
    return result;
  };
  const discard = () => {
    session.current += 1;
    void inOrder(() => WaStickerBridge.cancelSoundRecording()).catch(() => {});
  };

  // Leaving the screen or backgrounding the app never keeps a half recording or holds the mic.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' || phaseRef.current === 'idle' || phaseRef.current === 'saving') return;
      // The question took the finger away: go on hands-free once it is answered.
      if (asking.current) {
        set('locked');
        return;
      }
      set('idle');
      discard();
    });
    return () => {
      sub.remove();
      phaseRef.current = 'idle';
      discard();
    };
    // Only refs and the state setter are used.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = async () => {
    if (phaseRef.current === 'idle' || phaseRef.current === 'saving') return;
    const mine = ++session.current;
    set('saving');
    try {
      const uri = await inOrder(() => WaStickerBridge.stopSoundRecording());
      if (session.current !== mine) return;
      if (uri) {
        haptic('success');
        await onRecorded(uri);
      }
    } catch {
      if (session.current === mine) onProblem('Aufnahme ging nicht');
    }
    if (session.current === mine) set('idle');
  };
  const cancel = () => {
    if (phaseRef.current === 'idle' || phaseRef.current === 'saving') return;
    set('idle');
    haptic('snap');
    discard();
  };

  const running = phase === 'holding' || phase === 'locked';
  useEffect(() => {
    if (!running) return;
    const mine = session.current;
    const t = setInterval(() => {
      void WaStickerBridge.getRecordingLevel().then(({ level: raw, elapsedMs: ms }) => {
        // 0 = the microphone is still opening.
        if (session.current !== mine || ms <= 0) return;
        const now = loudness(raw);
        level.set(withTiming(now, { duration: Motion.recordPollMs }));
        setElapsedMs(ms);
        setSamples((all) => [...all, { ms, level: now }]);
        if (ms >= MAX_RECORD_MS) void finish();
      }).catch(() => {});
    }, Motion.recordPollMs);
    return () => clearInterval(t);
    // finish only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  return {
    phase,
    elapsedMs,
    samples,
    level,
    /** Finger down on the mic: the screen answers now, the microphone opens behind it. */
    async press() {
      if (phaseRef.current !== 'idle') return;
      const mine = ++session.current;
      const current = () => session.current === mine;
      pressedAt.current = Date.now();
      setElapsedMs(0);
      setSamples([]);
      level.set(0);
      set('holding');
      haptic('dragStart');
      asking.current = true;
      const allowed = await WaStickerBridge.requestMicPermission().catch(() => false);
      asking.current = false;
      if (!current()) return;
      if (!allowed) {
        session.current += 1;
        set('idle');
        onProblem('Mikrofon in den Android-Einstellungen erlauben');
        return;
      }
      try {
        await inOrder(async () => {
          if (current()) await WaStickerBridge.startSoundRecording();
        });
      } catch {
        if (!current()) return;
        session.current += 1;
        set('idle');
        onProblem('Das Mikrofon ist gerade nicht frei');
      }
    },
    /** Finger moved while holding: past the thresholds it throws away or goes on hands-free. */
    move(dx: number, dy: number) {
      if (phaseRef.current !== 'holding') return;
      const next = recordGesture(dx, dy);
      if (next === 'cancel') cancel();
      if (next === 'lock') {
        haptic('snap');
        set('locked');
      }
    },
    /** Finger up: a short tap goes on hands-free, a longer press ends the recording. */
    release() {
      if (phaseRef.current !== 'holding') return;
      if (releaseMeans(Date.now() - pressedAt.current) === 'lock') set('locked');
      else void finish();
    },
    stop: () => void finish(),
    cancel,
  };
}
