/** The way out of the save flow: the sticker flies onto its tile, everything else makes room (#427). */
import { useEffect, useRef, useState } from 'react';
import { ReduceMotion, type SharedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { quickGlide, type WindowRect } from '../../motion';
import { Motion } from '../../theme';

export interface FlowExit {
  /** 0 = save flow, 1 = only the pack page is left. */
  progress: SharedValue<number>;
  /** "Zum Pack" was tapped; nothing here reacts any more. */
  active: boolean;
  /** Where the sticker lands; null = it fades with the rest. */
  place: WindowRect | null;
  /** The card slides away; false = a short cross-fade only (reduced motion). */
  flying: boolean;
}

/** `reveal` brings up the page underneath and says where the sticker belongs; `onGone` runs after the motion. */
export function useFlowExit(reveal: () => Promise<WindowRect | null>, onGone: () => void) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const [active, setActive] = useState(false);
  const [target, setTarget] = useState<{ place: WindowRect | null } | null>(null);
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });

  useEffect(() => {
    if (!target) return;
    const done = () => gone.current();
    const finished = (ok?: boolean) => {
      'worklet';
      if (ok) scheduleOnRN(done);
    };
    progress.set(
      reduceMotion
        ? withTiming(1, { duration: Motion.fadeMs, reduceMotion: ReduceMotion.Never }, finished)
        : quickGlide(1, finished)
    );
  }, [target, reduceMotion, progress]);

  const start = async () => {
    if (active) return;
    setActive(true);
    const place = await reveal().catch(() => null);
    setTarget({ place: reduceMotion ? null : place });
  };

  const exit: FlowExit = { progress, active, place: target?.place ?? null, flying: !reduceMotion };
  return { exit, start };
}
