/** Plus of the header buttons: two bars with round ends, a little heavier than the line icons so it holds up beside the solid gear. */
import Svg, { Rect } from 'react-native-svg';

/** Length and thickness of the bars on a 256 grid, like the Phosphor icons. */
const LENGTH = 176;
const THICK = 36;
const ALONG = (256 - LENGTH) / 2;
const ACROSS = (256 - THICK) / 2;

export function HeaderPlusIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Rect x={ALONG} y={ACROSS} width={LENGTH} height={THICK} rx={THICK / 2} fill={color} />
      <Rect x={ACROSS} y={ALONG} width={THICK} height={LENGTH} rx={THICK / 2} fill={color} />
    </Svg>
  );
}
