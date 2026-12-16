/** "Stift" brushes and shapes (#278 S6): marker look and the points of a circle or rectangle drawn by dragging. */

/** Which brush draws: the pen, or the wider, half see-through marker. */
export type PenBrush = 'pen' | 'marker';

/** Freehand, or the next line becomes a circle / rectangle from start to end point. */
export type PenShape = 'free' | 'circle' | 'rect';

/** The marker draws this much wider than the chosen "Dicke" and half see-through. */
export const MARKER = { widthFactor: 2.5, opacity: 0.5 } as const;

/** Line width and opacity for a brush at the chosen thickness. */
export function brushLook(brush: PenBrush, size: number): { width: number; opacity: number } {
  return brush === 'marker' ? { width: size * MARKER.widthFactor, opacity: MARKER.opacity } : { width: size, opacity: 1 };
}

/** Points of a full ellipse in a circle: enough for a smooth curve, closed at the start. */
const CIRCLE_SEGMENTS = 48;

/**
 * x,y pairs of `shape` pulled open from (x0, y0) to (x1, y1): a closed ellipse inside that box,
 * or its rectangle. Freehand returns the two points unchanged.
 */
export function shapePoints(shape: PenShape, x0: number, y0: number, x1: number, y1: number): number[] {
  if (shape === 'rect') return [x0, y0, x1, y0, x1, y1, x0, y1, x0, y0];
  if (shape === 'circle') {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const rx = Math.abs(x1 - x0) / 2;
    const ry = Math.abs(y1 - y0) / 2;
    const out: number[] = [];
    for (let i = 0; i <= CIRCLE_SEGMENTS; i++) {
      const a = (i / CIRCLE_SEGMENTS) * Math.PI * 2;
      out.push(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
    }
    return out;
  }
  return [x0, y0, x1, y1];
}
