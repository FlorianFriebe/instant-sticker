import { Easing, withTiming, type AnimationCallback } from 'react-native-reanimated';
import { Motion } from '../theme';

const [X1, Y1, X2, Y2] = Motion.glide.bezier;
const GLIDE = { duration: Motion.glide.duration, easing: Easing.bezier(X1, Y1, X2, Y2) };

/**
 * Moves a shared value to `to` on the app's base curve (`Motion.glide`): quick
 * start, smooth ease-out, no overshoot. Works on the JS and the UI thread.
 */
export function glide<T extends number | string>(to: T, done?: AnimationCallback) {
  'worklet';
  return withTiming(to, GLIDE, done);
}
