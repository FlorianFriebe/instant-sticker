/**
 * Editor tool icons that Phosphor lacks: "Rundung" (CornerIcon), "Kontur" (RingIcon), "Kurven" (CurveIcon)
 * the "Schere" switch (ScissorIcon, plain or crossed out) and "Anfang / Ende hierher" (CutIcon).
 */
import Svg, { Circle, Line, Path } from 'react-native-svg';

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

/** "Kurven": a line that rises softly. */
export function CurveIcon({ size, color }: ToolIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 18c10 0 8-12 18-12" stroke={color} strokeWidth={STROKE} strokeLinecap="round" />
    </Svg>
  );
}

/** "Schere": cut off at the picture's edge; `crossed` = not cut, the layer stays whole. */
export function ScissorIcon({ size, color, crossed = false }: ToolIconProps & { crossed?: boolean }) {
  const line = { stroke: color, strokeWidth: STROKE, strokeLinecap: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={6} cy={6} r={3} stroke={color} strokeWidth={STROKE} />
      <Circle cx={6} cy={18} r={3} stroke={color} strokeWidth={STROKE} />
      <Line x1={20} y1={4} x2={8.1} y2={15.9} {...line} />
      <Line x1={14.5} y1={14.5} x2={20} y2={20} {...line} />
      <Line x1={8.1} y1={8.1} x2={12} y2={12} {...line} />
      {crossed ? <Line x1={3} y1={21} x2={21} y2={3} {...line} /> : null}
    </Svg>
  );
}

/** "Anfang hierher" / "Ende hierher": the bracket of that end and what is kept beside it. */
export function CutIcon({ size, color, edge }: ToolIconProps & { edge: 'start' | 'end' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={edge === 'start' ? 'M9 4H5v16h4M12 12h8' : 'M15 4h4v16h-4M4 12h8'} stroke={color} strokeWidth={STROKE + 0.6}
        strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
