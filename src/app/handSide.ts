/**
 * "Bedienseite": on tablets the editor panel and the pack list sit on this side (right by
 * default, left for left-handers). Dragging the panel's handle across or the setting changes it.
 */
import { createAppChoice } from './appChoice';

export type HandSide = 'right' | 'left';

export const useHandSide = createAppChoice<HandSide>('handSide', ['right', 'left'], 'right');
