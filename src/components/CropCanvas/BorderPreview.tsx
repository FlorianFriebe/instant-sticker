/** Live outline drawn outside a rectangular picture, matching the native frame geometry. */
import Svg, { Rect, Path } from 'react-native-svg';
import type { BorderKind } from '../../types';
import { roughOutlinePath } from './borderPreviewMath';
import type { Box } from './cropMath';

interface BorderPreviewProps {
  box: Box;
  radius: number;
  width: number;
  gap: number;
  color: string;
  kind: BorderKind;
}

export function BorderPreview({ box, radius, width, gap, color, kind }: BorderPreviewProps) {
  if (width <= 0) return null;
  const offset = gap + width / 2;
  const padding = gap + width * 2;
  const w = box.width + 2 * padding;
  const h = box.height + 2 * padding;
  const x = padding - offset;
  const y = padding - offset;
  const rectW = box.width + 2 * offset;
  const rectH = box.height + 2 * offset;
  const r = radius + offset;
  const props = { x, y, width: rectW, height: rectH, rx: r, stroke: color, fill: 'none' as const, strokeWidth: width, strokeLinecap: 'round' as const };
  return (
    <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: box.left - padding, top: box.top - padding }}>
      {kind === 'scribble' ? <>
        {[1, 2].map((seed) => <Path key={seed}
          d={roughOutlinePath({ left: x + (seed === 1 ? -width * 0.2 : width * 0.2), top: y + (seed === 1 ? width * 0.2 : -width * 0.2), width: rectW, height: rectH }, r, width, seed)}
          stroke={color} fill="none" strokeWidth={width * 0.45} strokeLinecap="round" strokeLinejoin="round" />)}
      </> : <Rect {...props} strokeDasharray={kind === 'dash' ? [width * 1.6, width * 2.6] : kind === 'dot' ? [0.01, width * 2] : undefined} />}
    </Svg>
  );
}
