/** Chunky plus of the header buttons, as heavy as the solid settings gear beside it. */
import Svg, { Rect } from 'react-native-svg';

/** Length, thickness and corners of the bars on a 256 grid, like the Phosphor icons. */
const LENGTH = 200;
const THICK = 68;
const CORNER = 16;
const ALONG = (256 - LENGTH) / 2;
const ACROSS = (256 - THICK) / 2;

export function BlockPlusIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Rect x={ALONG} y={ACROSS} width={LENGTH} height={THICK} rx={CORNER} fill={color} />
      <Rect x={ACROSS} y={ALONG} width={THICK} height={LENGTH} rx={CORNER} fill={color} />
    </Svg>
  );
}
