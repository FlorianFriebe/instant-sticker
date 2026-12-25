/** Dot matrix behind the sticker while it is being made; drawn by Android (DotWaveView.kt), nothing elsewhere. */
import { Platform, requireNativeComponent, StyleSheet, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '../../ThemeContext';
import type { SaveFlowLayout } from './saveFlowLayout';
import { useExportProgress } from './useExportProgress';

/** Still pictures report no progress; the level glides up to here until they are done. */
const LEVEL_WITHOUT_PROGRESS = 0.9;

interface NativeDotWaveProps extends ViewProps {
  /** Sticker centre x, centre y, side, header bottom, card top (dp). */
  area: number[];
  /** Filled and empty dots, "#RRGGBB". */
  dotColors: string[];
  level: number;
  clearing: boolean;
  still: boolean;
}

const NativeDotWave = Platform.OS === 'android' ? requireNativeComponent<NativeDotWaveProps>('DotWaveView') : null;

interface DotMatrixProps {
  layout: SaveFlowLayout;
  isAnimated: boolean;
  /** Finished: the last ring clears the dots. */
  finished: boolean;
}

export function DotMatrix({ layout, isAnimated, finished }: DotMatrixProps) {
  const progress = useExportProgress();
  const { colors } = useTheme();
  const still = useReducedMotion();
  if (!NativeDotWave) return null;
  const { sticker, top } = layout.low;
  const half = sticker.size / 2;
  return (
    <NativeDotWave
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      area={[sticker.x + half, sticker.y + half, sticker.size, layout.header, top]}
      dotColors={[colors.accent, colors.handle]}
      level={finished ? 1 : (progress?.fraction ?? (isAnimated ? 0 : LEVEL_WITHOUT_PROGRESS))}
      clearing={finished}
      still={still}
    />
  );
}
