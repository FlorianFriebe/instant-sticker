import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';
import { BackStack } from './backStack';

export const BackLevels = { tab: 0, screen: 1, mode: 2, editor: 3 } as const;
export type BackLevel = (typeof BackLevels)[keyof typeof BackLevels];

const stack = new BackStack();
let subscription: { remove: () => void } | null = null;

function ensureListener() {
  if (subscription) return;
  subscription = BackHandler.addEventListener('hardwareBackPress', () => stack.handleBack());
}

/**
 * Registers an open layer for the system back button / gesture.
 *
 * While `active` is true, back calls `onBack` (and nothing below it). The order
 * is the order in which layers became active, so the newest closes first. When
 * no layer is active, Android's default runs (the app goes to the background).
 * React Native `Modal`s handle back themselves via `onRequestClose`.
 *
 * `level` orders layers that open in the same render: a tab is 0, a screen on
 * top of it 1, a mode inside that screen 2, the editor 3.
 */
export function useBackLayer(active: boolean, onBack: () => void, level: BackLevel = 0): void {
  const handler = useRef(onBack);
  useEffect(() => {
    handler.current = onBack;
  });

  useEffect(() => {
    if (!active) return;
    ensureListener();
    return stack.push(() => {
      handler.current();
      return true;
    }, level);
  }, [active, level]);
}
