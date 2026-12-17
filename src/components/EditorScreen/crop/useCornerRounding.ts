/** Preserves independent rounding choices in the editor and old uniform styles. */
import { useCallback, useState } from 'react';
import type { CornerRadii } from '../../../types';
import { mixedRadii, resolveRadii, uniformRadii, updateRadii } from './cornerRoundingMath';

export function useCornerRounding(initial: number, restored?: CornerRadii) {
  const [radii, setRadii] = useState<CornerRadii>(() => resolveRadii(initial, restored));
  const setUniform = useCallback((ratio: number) => setRadii(uniformRadii(ratio)), []);
  return {
    radii,
    ratio: radii[0],
    individual: mixedRadii(radii) ? radii : undefined,
    setUniform,
    restore: (ratio: number, corners?: CornerRadii) => setRadii(resolveRadii(ratio, corners)),
    update: (mask: number, ratio: number) => setRadii((current) => updateRadii(current, mask, ratio)),
  };
}
