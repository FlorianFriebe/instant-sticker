/**
 * Phone pack grid: pinch to show fewer, bigger or more, smaller stickers (3 to 6 across). Each
 * step snaps with a short vibration; the tiles glide to their new places; the app remembers it.
 */
import { useEffect, useRef } from 'react';
import { usePinchGesture } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { createAppChoice } from '../../app/appChoice';
import { haptic } from '../../motion';
import { PACK_COLUMNS, pinchColumns } from './packGridMath';

const CHOICES = ['3', '4', '5', '6'] as const;
const usePackColumnsChoice = createAppChoice('packGridColumns', CHOICES, String(PACK_COLUMNS.start) as (typeof CHOICES)[number]);

export function usePackPinch(enabled: boolean) {
  const [choice, setChoice] = usePackColumnsChoice();
  const columns = Number(choice);
  /** Pinch scale at the last step, so every further 25 % moves one more column. */
  const base = useRef(1);
  const current = useRef(columns);
  useEffect(() => {
    current.current = columns;
  }, [columns]);

  const onScale = (scale: number) => {
    const next = pinchColumns(current.current, scale / base.current);
    if (next === current.current) return;
    base.current = scale;
    current.current = next;
    haptic('snap');
    setChoice(String(next) as (typeof CHOICES)[number]);
  };

  const resetBase = () => {
    base.current = 1;
  };

  const pinch = usePinchGesture({
    enabled,
    onActivate: () => {
      'worklet';
      scheduleOnRN(resetBase);
    },
    onUpdate: (e) => {
      'worklet';
      scheduleOnRN(onScale, e.scale);
    },
  });

  return { columns, pinch };
}
