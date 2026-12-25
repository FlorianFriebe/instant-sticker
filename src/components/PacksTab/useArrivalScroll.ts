/** Scrolls the pack page to the new sticker's tile while the page is still hidden under the save flow. */
import { useEffect } from 'react';
import { type ArrivalArea, arrivalScrollY } from './arrivalScrollMath';

interface UseArrivalScrollArgs extends ArrivalArea {
  arriving: boolean;
  /** All of the content is laid out, so it can be scrolled that far. */
  ready: boolean;
  scrollTo: (y: number) => void;
}

export function useArrivalScroll({ arriving, ready, scrollTo, ...area }: UseArrivalScrollArgs) {
  const y = arriving && ready ? arrivalScrollY(area) : 0;
  useEffect(() => {
    if (y > 0) scrollTo(y);
  }, [y, scrollTo]);
}
