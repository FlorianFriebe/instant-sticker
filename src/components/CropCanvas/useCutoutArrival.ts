/** Shared values of the cut-out layer: arrival (fade or "Punkte" with lift), "Vorher" crossfade, reduced motion. */
import { useEffect, useRef, useState } from 'react';
import {
  cancelAnimation, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { glide, haptic, quickGlide } from '../../motion';
import { Motion } from '../../theme';
import { hasNativeStage } from './CutoutStage';

const LIFT_RISE_MS = 90;

interface CutoutArrivalArgs {
  cutoutUri: string | null;
  peeking: boolean;
  /** Changes when a cut-out is new (`useSubjectLiftGate`). */
  liftNonce: number;
  /** A subject was recognised: it lifts. False = painted by hand, the background only dims. */
  lifts: boolean;
  /** The picture is loaded and arrives now: start "Punkte" (run number). */
  onReveal?: (run: number) => void;
}

export function useCutoutArrival({ cutoutUri, peeking, liftNonce, lifts, onReveal }: CutoutArrivalArgs) {
  const reduceMotion = useReducedMotion();
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  // A restored cut-out is simply there; a new one waits for its picture.
  const [atOnce] = useState(cutoutUri !== null && liftNonce === 0);
  const opacity = useSharedValue(atOnce && !peeking ? 1 : 0);
  const outline = useSharedValue(1);
  const lift = useSharedValue(1);
  const arrived = useRef(atOnce);
  const wasPeeking = useRef(peeking);
  const lastLift = useRef(0);
  const hapticTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = cutoutUri !== null && loadedUri === cutoutUri;
  const reveal = useRef(onReveal);
  useEffect(() => { reveal.current = onReveal; }, [onReveal]);

  useEffect(() => {
    const peekChanged = peeking !== wasPeeking.current;
    wasPeeking.current = peeking;
    const stop = () => {
      [opacity, outline, lift].forEach((v) => cancelAnimation(v));
      if (hapticTimer.current) clearTimeout(hapticTimer.current);
    };
    const target = peeking ? 0 : 1;

    if (cutoutUri === null) {
      stop();
      arrived.current = false;
      opacity.set(0);
      outline.set(1);
      lift.set(1);
      return;
    }
    if (!arrived.current) {
      if (!loaded) return;
      arrived.current = true;
      stop();
      const isNew = liftNonce > 0 && liftNonce !== lastLift.current && !peeking;
      lastLift.current = liftNonce;
      if (!isNew || reduceMotion) {
        opacity.set(isNew ? quickGlide(1) : target);
        if (isNew && lifts) haptic('snap');
        return;
      }
      if (!lifts) {
        opacity.set(quickGlide(1));
        return;
      }
      const dots = hasNativeStage && reveal.current !== undefined;
      const { underMs, liftMs, outlineMs } = Motion.cutoutDots;
      const rise = withSequence(withTiming(Motion.cutoutLiftScale, { duration: LIFT_RISE_MS }), withSpring(1, Motion.cutoutLift));
      if (dots) {
        reveal.current?.(liftNonce);
        opacity.set(withDelay(underMs, withTiming(1, { duration: 0 })));
        outline.set(0);
        outline.set(withDelay(outlineMs, glide(1)));
        lift.set(withDelay(liftMs, rise));
        hapticTimer.current = setTimeout(() => haptic('snap'), liftMs);
      } else {
        opacity.set(quickGlide(1));
        lift.set(rise);
        haptic('snap');
      }
      return;
    }
    if (peekChanged) {
      cancelAnimation(opacity);
      opacity.set(reduceMotion ? target : quickGlide(target));
      if (peeking) {
        cancelAnimation(lift);
        lift.set(reduceMotion ? 1 : quickGlide(1));
      }
    }
  }, [cutoutUri, loaded, peeking, liftNonce, lifts, reduceMotion, opacity, outline, lift]);

  useEffect(
    () => () => {
      [opacity, outline, lift].forEach((v) => cancelAnimation(v));
      if (hapticTimer.current) clearTimeout(hapticTimer.current);
    },
    [opacity, outline, lift]
  );

  return { opacity, outline, lift, onShown: setLoadedUri };
}
