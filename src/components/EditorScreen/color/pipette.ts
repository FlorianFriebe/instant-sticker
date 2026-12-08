/**
 * Pipette between a colour row and the canvas: a row starts it with what to do with the
 * picked colour; the canvas shows the loupe while it is on and hands the colour back.
 */
import { useSyncExternalStore } from 'react';

type Pick = (hex: string) => void;

let current: { owner: string; onPick: Pick } | null = null;
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Turns the pipette on for the row `owner`; tapping it again (same owner) turns it off. */
export function togglePipette(owner: string, onPick: Pick) {
  current = current?.owner === owner ? null : { owner, onPick };
  emit();
}

/** Turns the pipette off without a colour (with `owner`: only when that row has it). */
export function stopPipette(owner?: string) {
  if (!current || (owner !== undefined && current.owner !== owner)) return;
  current = null;
  emit();
}

/** Gives the picked colour to the row that asked and turns the pipette off. */
export function pickWithPipette(hex: string) {
  const target = current;
  current = null;
  emit();
  target?.onPick(hex);
}

/** Which row has the pipette on (null = off). */
export function usePipetteOwner(): string | null {
  return useSyncExternalStore(subscribe, () => current?.owner ?? null);
}
