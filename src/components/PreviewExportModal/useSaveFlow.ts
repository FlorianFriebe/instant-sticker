/** Steps of the save flow and when each one shows (#426). */
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { Motion } from '../../theme';

export type SaveStep = 'choose' | 'replace' | 'creating' | 'saved';

interface SaveFlowState {
  saving: boolean;
  /** The sticker is in its pack. */
  finished: boolean;
  /** "Ersetzen" is open. */
  replacing: boolean;
}

/** True once `on` has been true for `ms`; false again at once. */
function useAfter(on: boolean, ms: number): boolean {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setPassed(true), ms);
    return () => {
      clearTimeout(timer);
      setPassed(false);
    };
  }, [on, ms]);
  return on && passed;
}

export function useSaveFlow({ saving, finished, replacing }: SaveFlowState) {
  const reduceMotion = useReducedMotion();
  const cleared = useAfter(finished, reduceMotion ? 0 : Motion.progressClearMs);
  const dotsGone = useAfter(finished, reduceMotion ? 0 : Motion.dotWaveClearMs);
  const creating = saving && !finished;
  const showDetails = useAfter(creating, Motion.progressDetailsMs);

  const step: SaveStep = finished ? (cleared ? 'saved' : 'creating') : saving ? 'creating' : replacing ? 'replace' : 'choose';
  return {
    step,
    /** Percent and "Abbrechen"; they would only flash when the sticker is quick. */
    showDetails,
    /** The dot matrix is on screen. */
    showDots: creating || (finished && !dotsGone),
  };
}
