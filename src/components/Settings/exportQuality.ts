/** Shared export quality choice stored with the app's editor settings. */
import { createAppChoice } from '../../app/appChoice';

const EXPORT_QUALITIES = ['smooth', 'balanced', 'sharp', 'small'] as const;
type ExportQuality = typeof EXPORT_QUALITIES[number];

export const EXPORT_QUALITY_OPTIONS: readonly { value: ExportQuality; label: string }[] = [
  { value: 'smooth', label: 'Flüssig' },
  { value: 'balanced', label: 'Normal' },
  { value: 'sharp', label: 'Scharf' },
  { value: 'small', label: 'Klein' },
];

export const useExportQuality = createAppChoice<ExportQuality>('exportQuality', EXPORT_QUALITIES, 'balanced');
