/**
 * The finger on the microphone (#419): tap or hold records. While held it can be slid onto the trash
 * (left) or the lock (right, or up); only letting go there counts, so sliding back changes nothing.
 */
import { useRef, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { haptic, quickGlide } from '../../../motion';
import { Motion } from '../../../theme';
import { recordZone, type RecordZone } from './recordMath';
import { useRecorder, type RecorderEvents } from './useRecorder';

/** [reach]: distance from the microphone to the trash and the lock. */
export function useHoldToRecord(events: RecorderEvents, reach: number) {
  const rec = useRecorder(events);
  const dragX = useSharedValue(0);
  const [zone, setZone] = useState<RecordZone>('hold');
  const zoneRef = useRef<RecordZone>('hold');
  const start = useRef({ x: 0, y: 0 });
  /** When the microphone last came off a target: it catches up with the finger instead of jumping. */
  const leftAt = useRef(0);

  const enter = (next: RecordZone) => {
    zoneRef.current = next;
    setZone(next);
  };
  const letGo = () => {
    dragX.set(quickGlide(0));
    enter('hold');
  };
  return {
    rec,
    dragX,
    /** What letting go now would do. */
    zone,
    grant: (e: GestureResponderEvent) => {
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      dragX.set(0);
      enter('hold');
      void rec.press();
    },
    move: (e: GestureResponderEvent) => {
      if (rec.phase !== 'holding') return;
      const dx = e.nativeEvent.pageX - start.current.x;
      const next = recordZone(dx, e.nativeEvent.pageY - start.current.y);
      if (next !== zoneRef.current) {
        if (next === 'hold') leftAt.current = Date.now();
        else {
          haptic('snap');
          dragX.set(quickGlide(next === 'cancel' ? -reach : reach));
        }
        enter(next);
      }
      if (next !== 'hold') return;
      dragX.set(Date.now() - leftAt.current < Motion.quickGlideMs ? withTiming(dx, { duration: Motion.recordPollMs }) : dx);
    },
    release: () => {
      const at = zoneRef.current;
      letGo();
      if (at === 'cancel' && rec.phase === 'holding') rec.cancel();
      else if (at === 'lock') rec.lock();
      else rec.release();
    },
    /** Android took the finger away (a dialog, a call): never throws anything away. */
    interrupted: () => {
      letGo();
      rec.release();
    },
    /** "Freihändig" tapped: records without a finger on the microphone. */
    startHandsFree: () => {
      void rec.press();
      rec.lock();
    },
  };
}

export type HoldToRecord = ReturnType<typeof useHoldToRecord>;
