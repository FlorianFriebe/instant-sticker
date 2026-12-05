import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  type SharedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { TEXT_ANIM_LOOP_MS } from './textAnimMath';

/**
 * Loop position (0..1) for the effect preview of the texts. Runs only while
 * `running`; when paused it shows the finished state, so a touched text is fully visible.
 */
export function useTextAnimClock(running: boolean): SharedValue<number> {
  const progress = useSharedValue(1);
  useEffect(() => {
    if (!running) {
      cancelAnimation(progress);
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(withRepeat(withTiming(1, { duration: TEXT_ANIM_LOOP_MS, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(progress);
  }, [running, progress]);
  return progress;
}
