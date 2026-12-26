/** Very narrow windows (old phones, large display size): labels get one step smaller so no word is cut off. */
import { useWindowDimensions } from 'react-native';
import { FontSize } from '../../theme';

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

/** True in a window too narrow for icon and word side by side: the word stays, the icon goes. */
export function useNarrow(): boolean {
  return useWindowDimensions().width < NARROW_WINDOW;
}

/** `labelSize` for the current window. */
export function useLabelSize(): (size: number) => number {
  const { width } = useWindowDimensions();
  return (size) => labelSize(size, width);
}
