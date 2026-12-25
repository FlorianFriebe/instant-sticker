/** Decides when a cut-out is new and may play its arrival (dots, lift), and when it only appears. */
import { useState } from 'react';

const MAX_SEEN_URIS = 64;

/**
 * Tracks cutout URIs across tab switches so Subject Lift only fires once when a
 * genuinely new cutout result arrives while not peeking (never on restored drafts,
 * peek release, or returning from Trimmen). `replay`: cutting the same photo out again counts as new.
 */
export function useSubjectLiftGate(
  cutoutUri: string | null,
  cutoutPeeking: boolean,
  cutoutWorking: boolean,
  replay = false
): number {
  const [gate, setGate] = useState(() => ({
    seenUris: cutoutUri ? [cutoutUri] : ([] as string[]),
    prevUri: cutoutUri,
    prevWorking: cutoutWorking,
    liftNonce: 0,
    nextNonce: 0,
  }));

  if (cutoutUri !== gate.prevUri || cutoutWorking !== gate.prevWorking) {
    if (!cutoutUri) {
      setGate({
        seenUris: gate.seenUris,
        prevUri: null,
        prevWorking: cutoutWorking,
        liftNonce: 0,
        nextNonce: gate.nextNonce,
      });
    } else {
      const alreadySeen = gate.seenUris.includes(cutoutUri);
      const nextSeen = alreadySeen
        ? gate.seenUris
        : [...gate.seenUris.slice(-(MAX_SEEN_URIS - 1)), cutoutUri];
      const isNewArrival = gate.prevUri === null || gate.prevWorking;
      const shouldLift = (!alreadySeen || replay) && isNewArrival && !cutoutPeeking;
      const nextNonce = shouldLift ? gate.nextNonce + 1 : gate.nextNonce;
      setGate({
        seenUris: nextSeen,
        prevUri: cutoutUri,
        prevWorking: cutoutWorking,
        liftNonce: shouldLift ? nextNonce : gate.liftNonce,
        nextNonce,
      });
    }
  }

  return gate.liftNonce;
}
