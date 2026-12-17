/** Shared midpoint curve geometry for the live pen and saved line preview. */
export function dampPoint(points: number[], x: number, y: number): number[] {
  const n = points.length;
  if (n < 2) return [x, y];
  return [points[n - 2]! * 0.35 + x * 0.65, points[n - 1]! * 0.35 + y * 0.65];
}

export function smoothPath(points: number[]): string {
  if (points.length < 2) return '';
  let path = `M ${points[0]} ${points[1]}`;
  for (let i = 2; i + 3 < points.length; i += 2) {
    const x = points[i]!;
    const y = points[i + 1]!;
    path += ` Q ${x} ${y} ${(x + points[i + 2]!) / 2} ${(y + points[i + 3]!) / 2}`;
  }
  if (points.length >= 4) path += ` L ${points[points.length - 2]} ${points[points.length - 1]}`;
  return path;
}
