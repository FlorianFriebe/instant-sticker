/** Labels that must fit: one step smaller in very narrow windows, and no more system font growth than there is room for. */
import { useWindowDimensions } from 'react-native';
import { FontSize, MAX_FONT_SCALE } from '../../theme';

/** Android's usual smallest phone width in dp; below it the editor labels no longer fit at full size. */
const NARROW_WINDOW = 360;

/** One step down the scale for labels in rows of equal buttons. */
const SMALLER: Record<number, number> = {
  [FontSize.xl]: FontSize.body,
  [FontSize.body]: FontSize.xs,
  [FontSize.sm]: FontSize.tiny,
  [FontSize.xs]: FontSize.micro,
};

/** Font size for a label: `size`, or the smaller one from the scale in a narrow window. */
export function labelSize(size: number, windowWidth: number): number {
  return windowWidth < NARROW_WINDOW ? (SMALLER[size] ?? size) : size;
}

/**
 * How far labels on buttons may grow with the system font. At `NARROW_WINDOW` they just fit at normal
 * size, so they grow by the width that is there on top of it; other text always grows to MAX_FONT_SCALE.
 */
export function labelScale(windowWidth: number): number {
  return Math.min(MAX_FONT_SCALE, Math.max(1, windowWidth / NARROW_WINDOW));
}

/** True in a window too narrow for icon and word side by side: the word stays, the icon goes. */
export function useNarrow(): boolean {
  return useWindowDimensions().width < NARROW_WINDOW;
}

/** `labelSize` for the current window. */
export function useLabelSize(): (size: number) => number {
  const { width } = useWindowDimensions();
  return (size) => labelSize(size, width);
}
