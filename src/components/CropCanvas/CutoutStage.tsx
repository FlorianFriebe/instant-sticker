/**
 * Drawings over the photo in "Freistellen": glowing outlines of the found subjects, strokes that cut
 * live under the finger, and "Punkte". Android draws them (CutoutStageView.kt); elsewhere plain lines.
 */
import { Platform, requireNativeComponent, StyleSheet, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Polygon, Polyline } from 'react-native-svg';
import { useTheme } from '../../ThemeContext';
import { Colors } from '../../theme';
import type { BrushStroke } from '../../types';
import { argbOf } from '../EditorScreen/color/colorMath';
import type { Box } from './cropMath';
import { useLiveStroke, type LiveStroke } from './liveStroke';

/** The stroke under the finger shows its colour until it is let go. */
type StageStroke = BrushStroke & { live?: boolean };

interface NativeStageProps extends ViewProps {
  picture: string;
  area: number[];
  stageColors: string[];
  glow: number[][];
  strokes: StageStroke[];
  dots: number[];
  still: boolean;
}

const NativeStage = Platform.OS === 'android' ? requireNativeComponent<NativeStageProps>('CutoutStageView') : null;

/** True where "Punkte" can play. */
export const hasNativeStage = NativeStage !== null;

/** A run of "Punkte": a new id starts it at x/y (0..1). */
export interface DotsRun { id: number; x: number; y: number }

interface CutoutStageProps {
  uri: string;
  imgBox: Box;
  /** How the removed background is dimmed (any CSS colour). */
  scrim: string;
  /** Outlines of the subjects to tap, x,y pairs 0..1; empty = no glow. */
  glow: number[][];
  /** Finished strokes not yet in the cut-out picture. */
  pending: BrushStroke[];
  live: LiveStroke;
  dots: DotsRun | null;
}

const RING_LINE = 3;
const TINT = 0.42;

export function CutoutStage({ uri, imgBox, scrim, glow, pending, live, dots }: CutoutStageProps) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const now = useLiveStroke(live);
  const strokes: StageStroke[] = now ? [...pending, { ...now, live: true }] : pending;
  if (NativeStage) {
    return (
      <NativeStage
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        picture={uri}
        area={[imgBox.left, imgBox.top, imgBox.width, imgBox.height]}
        stageColors={[argbOf(colors.accentOnMedia), argbOf(scrim), argbOf(Colors.brushErase)]}
        glow={glow}
        strokes={strokes}
        dots={dots ? [dots.id, dots.x, dots.y] : [0, 0, 0]}
        still={still}
      />
    );
  }
  const longSide = Math.max(1, imgBox.width, imgBox.height);
  const toScreen = (points: number[]) =>
    points.map((v, i) => (i % 2 === 0 ? imgBox.left + v * imgBox.width : imgBox.top + v * imgBox.height)).join(',');
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%">
      {glow.map((contour, i) => (
        <Polygon key={`g${i}`} points={toScreen(contour)} fill={colors.accentOnMedia} fillOpacity={0.12} stroke={Colors.white} strokeWidth={RING_LINE} strokeLinejoin="round" />
      ))}
      {glow.map((contour, i) => (
        <Polygon key={`l${i}`} points={toScreen(contour)} fill="none" stroke={colors.accentOnMedia} strokeWidth={RING_LINE}
          strokeDasharray={`${longSide * 0.26} ${longSide * 0.7}`} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {strokes.map((s, i) =>
        s.mode === 'area' || s.mode === 'subject' ? (
          <Polygon key={`s${i}`} points={toScreen(s.points)} fill={s.erase ? Colors.brushErase : colors.accentOnMedia} fillOpacity={TINT}
            stroke={s.erase ? Colors.brushErase : colors.accentOnMedia} strokeWidth={RING_LINE} strokeLinejoin="round" />
        ) : (
          <Polyline key={`s${i}`} points={toScreen(s.points.length === 2 ? [...s.points, s.points[0]! + 1e-4, s.points[1]!] : s.points)} fill="none"
            stroke={s.erase ? Colors.brushErase : colors.accentOnMedia} strokeOpacity={TINT} strokeWidth={s.radius * 2 * longSide} strokeLinecap="round" strokeLinejoin="round" />
        )
      )}
    </Svg>
  );
}
