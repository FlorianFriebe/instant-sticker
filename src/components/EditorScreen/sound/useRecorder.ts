/**
 * "Aufnahme" like WhatsApp (#345): hold the mic to record, slide left to throw it away, slide up
 * to lock (hands free, then trash or stop), let go to keep it. Polls level and time for the bar.
 */
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { haptic } from '../../../motion';
import { WaStickerBridge } from '../../../native/waSticker';
import { recordGesture, type RecordPhase } from './recordMath';

const POLL_MS = 90;
/** Shorter than this was a tap, not a recording. */
const MIN_RECORD_MS = 500;
const MAX_RECORD_MS = 60_000;
const LEVELS = 14;

export interface RecorderEvents {
  /** A kept recording (its file uri). */
  onRecorded: (uri: string) => void;
  /** Short hint, e.g. "Zum Aufnehmen gedrückt halten". */
  onHint: (text: string) => void;
}

export function useRecorder({ onRecorded, onHint }: RecorderEvents) {
  const [phase, setPhase] = useState<RecordPhase>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(LEVELS).fill(0));
  /** Finger offset while holding, for the "‹ Weg" and lock hints. */
  const [drag, setDrag] = useState({ dx: 0, dy: 0 });
  const phaseRef = useRef<RecordPhase>('idle');
  const allowed = useRef(false);
  const elapsedRef = useRef(0);
  const set = (next: RecordPhase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  // Leaving the screen or backgrounding the app never keeps a half recording or holds the mic.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' || phaseRef.current === 'idle') return;
      set('idle');
      setDrag({ dx: 0, dy: 0 });
      void WaStickerBridge.cancelSoundRecording().catch(() => {});
    });
    return () => {
      sub.remove();
      void WaStickerBridge.cancelSoundRecording().catch(() => {});
    };
  }, []);

  const finish = async () => {
    if (phaseRef.current === 'idle') return;
    set('idle');
    setDrag({ dx: 0, dy: 0 });
    const uri = await WaStickerBridge.stopSoundRecording().catch(() => null);
    if (!uri || elapsedRef.current < MIN_RECORD_MS) {
      onHint('Zum Aufnehmen gedrückt halten');
      return;
    }
    haptic('success');
    onRecorded(uri);
  };
  const cancel = () => {
    if (phaseRef.current === 'idle') return;
    set('idle');
    setDrag({ dx: 0, dy: 0 });
    haptic('snap');
    void WaStickerBridge.cancelSoundRecording().catch(() => {});
  };

  useEffect(() => {
    if (phase === 'idle') return;
    const t = setInterval(() => {
      void WaStickerBridge.getRecordingLevel().then(({ level, elapsedMs: ms }) => {
        elapsedRef.current = ms;
        setElapsedMs(ms);
        setLevels((l) => [...l.slice(1), level]);
        if (ms >= MAX_RECORD_MS && phaseRef.current !== 'idle') void finish();
      }).catch(() => {});
    }, POLL_MS);
    return () => clearInterval(t);
    // finish only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return {
    phase,
    elapsedMs,
    levels,
    drag,
    /** Finger down on the mic. */
    async press() {
      if (!allowed.current) {
        allowed.current = await WaStickerBridge.requestMicPermission().catch(() => false);
        if (!allowed.current) {
          onHint('Ohne Mikrofon-Erlaubnis geht keine Aufnahme. Erlauben in den Android-Einstellungen.');
          return;
        }
        // The permission dialog took the finger: the next hold records.
        onHint('Jetzt gedrückt halten zum Aufnehmen');
        return;
      }
      try {
        await WaStickerBridge.startSoundRecording();
        elapsedRef.current = 0;
        setElapsedMs(0);
        setLevels(Array(LEVELS).fill(0));
        haptic('dragStart');
        set('holding');
      } catch {
        onHint('Aufnahme ging nicht');
      }
    },
    /** Finger moved while holding: past the thresholds it throws away or locks. */
    move(dx: number, dy: number) {
      if (phaseRef.current !== 'holding') return;
      setDrag({ dx, dy });
      const next = recordGesture(dx, dy);
      if (next === 'cancel') cancel();
      if (next === 'lock') {
        haptic('snap');
        setDrag({ dx: 0, dy: 0 });
        set('locked');
      }
    },
    /** Finger up: keeps the recording unless it is locked (then trash or stop decide). */
    release() {
      if (phaseRef.current === 'holding') void finish();
    },
    stop: () => void finish(),
    cancel,
  };
}
