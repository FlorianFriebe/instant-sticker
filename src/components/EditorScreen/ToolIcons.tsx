/** Editor tool icons that Phosphor lacks: "Rundung" (CornerIcon) and "Kontur" (RingIcon). */
import Svg, { Circle, Path } from 'react-native-svg';

interface ToolIconProps {
  size: number;
  color: string;
}

/** Stroke width of the editor tool icons, as drawn in the design (2.2 on a 24 grid). */
const STROKE = 2.2;

/** "Rundung": one rounded corner. */
export function CornerIcon({ size, color }: ToolIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 20V10a6 6 0 0 1 6-6h10" stroke={color} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** "Kontur": a ring (outline around a shape). */
export function RingIcon({ size, color }: ToolIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8} stroke={color} strokeWidth={STROKE} />
      <Circle cx={12} cy={12} r={4} stroke={color} strokeWidth={STROKE} />
    </Svg>
  );
}
