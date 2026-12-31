/**
 * Drives the Sticker-Magnet pill animation (Variante A „Einsaugen“): magnet turn with a click,
 * letters pulled into the poles, new state text gliding in and the endless particle stream.
 */
import { useEffect, useRef } from 'react';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { glide } from '../../motion';
import { Motion } from '../../theme';
import { pullDurationMs } from './magnetAttractMath';

/** The icon circle squashes this much when the magnet clicks into place. */
const CLICK_SQUASH = 0.86;
const CLICK_SQUASH_MS = 80;
const LINEAR = Easing.linear;
/** The white fill wave begins sweeping right-to-left this long before the new text arrives. */
const ARRIVE_LEAD_MS = 160;

/**
 * `longestLine` = letters of the longest swallowed line, so the pull timeline fits every letter.
 * `unseen` = the page is mounted but not drawn: the endless stream would only cost battery.
 */
export function useMagnetAttract(running: boolean, longestLine: number, unseen = false) {
  const reduceMotion = useReducedMotion();
  const pullEnd = pullDurationMs(longestLine, Motion.magnetLetterStaggerMs, Motion.magnetLetterMs);
  const start = running ? 1 : 0;
  /** Pill colour: 0 glass, 1 white. */
  const on = useSharedValue(start);
  /** Magnet angle in degrees (0 or -magnetTurnDeg). */
  const turn = useSharedValue(running ? -Motion.magnetTurnDeg : 0);
  const click = useSharedValue(1);
  /** Pull timeline in ms: 0 = old text at rest, pullEnd = swallowed. */
  const pull = useSharedValue(running ? pullEnd : 0);
  /** New state text: 0 hidden, 1 in place. */
  const shown = useSharedValue(start);
  const loop = useSharedValue(0);
  const stream = useSharedValue(start);
  const first = useRef(true);

  useEffect(() => {
    const target = running ? 1 : 0;
    const angle = running ? -Motion.magnetTurnDeg : 0;
    if (first.current || reduceMotion) {
      first.current = false;
      on.set(target);
      turn.set(angle);
      pull.set(running ? pullEnd : 0);
      shown.set(target);
      stream.set(reduceMotion ? 0 : target);
      return;
    }
    turn.set(withSpring(angle, Motion.magnetTurn));
    if (running) {
      click.set(
        withDelay(
          Motion.magnetClickMs,
          withSequence(withTiming(CLICK_SQUASH, { duration: CLICK_SQUASH_MS }), withSpring(1, Motion.magnetTurn))
        )
      );
      pull.set(withTiming(pullEnd, { duration: pullEnd, easing: LINEAR }));
      // The pill turns white only once the letters are gone, so none flies over white.
      const arrive = Math.max(Motion.magnetArriveDelayMs, pullEnd);
      on.set(withDelay(arrive - ARRIVE_LEAD_MS, glide(1)));
      shown.set(withDelay(arrive, glide(1)));
      stream.set(withDelay(arrive, glide(1)));
    } else {
      on.set(glide(0));
      shown.set(withTiming(0, { duration: Motion.fadeMs }));
      stream.set(withTiming(0, { duration: Motion.fadeMs }));
      // Released: the letters fly back out of the poles to their places.
      pull.set(withDelay(Motion.fadeMs, withTiming(0, { duration: pullEnd, easing: LINEAR })));
    }
  }, [running, reduceMotion, pullEnd, on, turn, click, pull, shown, stream]);

  useEffect(() => {
    if (!running || reduceMotion || unseen) {
      cancelAnimation(loop);
      return;
    }
    loop.set(0);
    loop.set(withRepeat(withTiming(1, { duration: Motion.magnetFlowMs, easing: LINEAR }), -1, false));
    return () => cancelAnimation(loop);
  }, [running, reduceMotion, unseen, loop]);

  return { on, turn, click, pull, shown, loop, stream };
}
