/** "Drehen → Winkel": the tilt ruler shows its value at once; the tilted copy is made when the ruler settles. */
import { useState } from 'react';
import { withAngle, type Orientation } from './orientMath';

/**
 * Keeps the ruler's value while the tilted copy of the photo is made. `apply` gets the
 * orientation with the new tilt once the ruler has settled; until the copy is there,
 * `previewDeg` is how much further the canvas should turn the current picture.
 */
export function useTilt(orientation: Orientation, apply: (next: Orientation) => void) {
  const applied = orientation.angle ?? 0;
  const [draft, setDraft] = useState<number | null>(null);
  const [seen, setSeen] = useState(applied);
  if (seen !== applied) {
    // The copy with the new tilt arrived (or the photo changed): the ruler follows it.
    setSeen(applied);
    if (draft === applied) setDraft(null);
  }
  const angle = draft ?? applied;
  return {
    angle,
    previewDeg: angle - applied,
    onChange: (v: number) => setDraft(v),
    onChangeEnd: (v: number) => {
      if (v === applied) {
        setDraft(null);
        return;
      }
      setDraft(v);
      apply(withAngle(orientation, v));
    },
  };
}
