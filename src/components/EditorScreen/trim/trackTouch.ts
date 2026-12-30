/**
 * Where the finger is on a track, measured from where it touched down. React Native reports `locationX`
 * against whatever view is under the finger, so it jumps as soon as the finger slides off the track
 * onto the buttons below; the distance on the screen does not.
 */
import type { GestureResponderEvent } from 'react-native';

export interface TouchAnchor {
  x: number;
  y: number;
  pageX: number;
  pageY: number;
}

/** Call on touch down, while the finger is certainly on the track. */
export function anchorOf({ nativeEvent: e }: GestureResponderEvent): TouchAnchor {
  return { x: e.locationX, y: e.locationY, pageX: e.pageX, pageY: e.pageY };
}

/** Position on the track, also when the finger has long left it. */
export function pointFrom(anchor: TouchAnchor, { nativeEvent: e }: GestureResponderEvent): { x: number; y: number } {
  return { x: anchor.x + e.pageX - anchor.pageX, y: anchor.y + e.pageY - anchor.pageY };
}
