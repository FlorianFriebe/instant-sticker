/** The finger on the microphone (#419): hold records, left throws away, up keeps recording hands-free. */
import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { quickGlide } from '../../../motion';
import { recordGesture } from './recordMath';
import { useRecorder, type RecorderEvents } from './useRecorder';

export function useHoldToRecord(events: RecorderEvents) {
  const rec = useRecorder(events);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const start = useRef({ x: 0, y: 0 });
  const decided = useRef(false);

  const letGo = () => {
    dragX.set(quickGlide(0));
    dragY.set(quickGlide(0));
  };
  return {
    rec,
    dragX,
    dragY,
    grant: (e: GestureResponderEvent) => {
      start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
      decided.current = false;
      dragX.set(0);
      dragY.set(0);
      void rec.press();
    },
    move: (e: GestureResponderEvent) => {
      if (decided.current) return;
      const dx = e.nativeEvent.pageX - start.current.x;
      const dy = e.nativeEvent.pageY - start.current.y;
      if (recordGesture(dx, dy) !== 'hold') {
        decided.current = true;
        letGo();
        rec.move(dx, dy);
        return;
      }
      dragX.set(Math.min(0, dx));
      dragY.set(Math.min(0, dy));
    },
    release: () => {
      letGo();
      rec.release();
    },
  };
}

export type HoldToRecord = ReturnType<typeof useHoldToRecord>;
