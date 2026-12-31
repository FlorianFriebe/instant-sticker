/** The way out of the save flow: the sticker flies onto its tile, everything else makes room (#427). */
import { useEffect, useRef, useState } from 'react';
import { ReduceMotion, type SharedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { afterPaint, quickGlide, type WindowRect } from '../../motion';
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

interface FlowWay {
  /** Brings up the page underneath and says where the sticker belongs there. */
  reveal: () => Promise<WindowRect | null>;
  /** Runs after the motion. */
  onGone: () => void;
}

/** `reveal` and `onGone` are the usual way out ("Zum Pack"); `start` takes another one ("Startseite"). */
export function useFlowExit(reveal: () => Promise<WindowRect | null>, onGone: () => void) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const [active, setActive] = useState(false);
  const [target, setTarget] = useState<{ place: WindowRect | null; onGone?: () => void } | null>(null);
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });

  useEffect(() => {
    if (!target) return;
    const done = () => (target.onGone ?? gone.current)();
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

  const start = async (way?: FlowWay) => {
    if (active) return;
    setActive(true);
    const place = await (way?.reveal ?? reveal)().catch(() => null);
    setTarget({ place: reduceMotion ? null : place, onGone: way?.onGone });
  };

  /** The page underneath needs no place for the sticker, only a moment to be drawn. */
  const startPlain = (show: () => void, onGone: () => void) =>
    start({
      reveal: () => {
        show();
        return new Promise((resolve) => afterPaint(() => resolve(null)));
      },
      onGone,
    });

  const exit: FlowExit = { progress, active, place: target?.place ?? null, flying: !reduceMotion };
  return { exit, start, startPlain };
}
