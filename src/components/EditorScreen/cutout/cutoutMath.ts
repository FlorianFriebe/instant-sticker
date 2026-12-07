/** Pure helpers for "Freistellen" (no React). */
import type { CutoutMethod } from './useCutout';

/**
 * Method after switching "Auto" or "Stift" on or off; null = cutting out is off.
 * Auto alone = 'auto', Stift alone = 'manual', both = 'adjust'.
 */
export function toggledMethod(method: CutoutMethod | null, tool: 'auto' | 'pen'): CutoutMethod | null {
  const auto = method === 'auto' || method === 'adjust';
  const pen = method === 'adjust' || method === 'manual';
  const nextAuto = tool === 'auto' ? !auto : auto;
  const nextPen = tool === 'pen' ? !pen : pen;
  if (nextAuto && nextPen) return 'adjust';
  if (nextAuto) return 'auto';
  if (nextPen) return 'manual';
  return null;
}
