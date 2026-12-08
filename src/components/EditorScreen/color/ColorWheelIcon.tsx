/** Small colour wheel drawn as hue slices: the button that opens "Eigene Farbe" (instead of a plus). */
import Svg, { Circle, Path } from 'react-native-svg';
import { hslToHex } from './colorMath';

interface ColorWheelIconProps {
  size: number;
  /** Fill of the small centre dot (the panel's sheet colour). */
  centre: string;
}

const SLICES = 12;

function slicePath(r: number, i: number): string {
  const a0 = (i / SLICES) * 2 * Math.PI - Math.PI / 2;
  const a1 = ((i + 1) / SLICES) * 2 * Math.PI - Math.PI / 2;
  const x0 = r + r * Math.cos(a0);
  const y0 = r + r * Math.sin(a0);
  const x1 = r + r * Math.cos(a1);
  const y1 = r + r * Math.sin(a1);
  return `M${r},${r} L${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1} Z`;
}

/** Twelve hue slices around a small dot. */
export function ColorWheelIcon({ size, centre }: ColorWheelIconProps) {
  const r = size / 2;
  return (
    <Svg width={size} height={size}>
      {Array.from({ length: SLICES }, (_, i) => (
        <Path key={i} d={slicePath(r, i)} fill={hslToHex((i / SLICES) * 360, 0.85, 0.55)} />
      ))}
      <Circle cx={r} cy={r} r={r * 0.32} fill={centre} />
    </Svg>
  );
}
