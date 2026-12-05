/**
 * "Reihenfolge": moves `moving` (in their current order) in front of `target`,
 * or to the end when `target` is null. A target that is itself moving changes nothing.
 */
export function moveBefore(order: string[], moving: string[], target: string | null): string[] {
  if (target !== null && moving.includes(target)) return order;
  const picked = order.filter((n) => moving.includes(n));
  const rest = order.filter((n) => !moving.includes(n));
  const at = target === null ? rest.length : rest.indexOf(target);
  if (at < 0) return order;
  return [...rest.slice(0, at), ...picked, ...rest.slice(at)];
}
