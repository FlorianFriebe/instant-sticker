/** What the curve view draws (#420): pictures of the trimmed range, guide lines, both curves and their points. */
import { memo, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../../ThemeContext';
import { Colors, Fonts, FontSize, Space, TrimLayout } from '../../../theme';
import { Text } from '../../ui/Text';
import { type CurveKind, type CurvePoint, valueAt } from './curveMath';
import { type CurveAxis, msOf, xOf, yOf } from './curveTouch';

/** Pieces a curve is drawn with. */
const DRAW_STEPS = 120;
const LINE = 2.5;
const LINE_EDGE = 6;
const GUIDE_LABELS = [
  { value: 2, label: '2×' },
  { value: 1, label: '1×' },
  { value: 0.5, label: '0,5×' },
];

interface RangePicturesProps {
  thumbnails: string[];
  durationMs: number;
  axis: CurveAxis;
}

/** The timeline's thumbnails, repeated so that each stands where its moment is on the zoomed strip. */
export const RangePictures = memo(function RangePictures({ thumbnails, durationMs, axis }: RangePicturesProps) {
  const cells = Math.max(1, Math.round(axis.width / TrimLayout.frameWidth));
  return (
    <View style={styles.pictures}>
      {thumbnails.length > 0 ? Array.from({ length: cells }, (_, i) => {
        const ms = msOf(axis, ((i + 0.5) / cells) * axis.width);
        const uri = thumbnails[Math.min(thumbnails.length - 1, Math.floor((ms / Math.max(1, durationMs)) * thumbnails.length))];
        return <Image key={i} source={{ uri }} style={styles.picture} resizeMode="cover" />;
      }) : null}
    </View>
  );
});

interface CurveLineProps {
  kind: CurveKind;
  points: CurvePoint[];
  /** Value while there are no points. */
  base: number;
  axis: CurveAxis;
  height: number;
  /** The selected point, or null. */
  selected: number | null;
  /** Names of the guide lines, where the track is high enough. */
  guides?: boolean;
}

/** One curve with its points: round = "Kurve", square = "Hart". */
export const CurveLine = memo(function CurveLine({ kind, points, base, axis, height, selected, guides = false }: CurveLineProps) {
  const { colors } = useTheme();
  const path = useMemo(() => {
    const y = (value: number) => yOf(kind, value, height).toFixed(1);
    // Every hard step gets its own two corners, so it stands upright.
    const jumps = points.flatMap((p, i) => {
      const next = points[i + 1];
      return p.hard && next ? [next.ms - 0.01, next.ms] : [];
    });
    const times = Array.from({ length: DRAW_STEPS + 1 }, (_, i) => axis.startMs + (i / DRAW_STEPS) * (axis.endMs - axis.startMs))
      .concat(jumps.filter((ms) => ms > axis.startMs && ms < axis.endMs))
      .sort((a, b) => a - b);
    const inner = times.map((ms) => `L${xOf(axis, ms).toFixed(1)} ${y(valueAt(kind, points, base, ms))}`);
    const first = y(valueAt(kind, points, base, axis.startMs));
    const last = y(valueAt(kind, points, base, axis.endMs));
    return `M0 ${first}${inner.join('')}L${axis.width} ${last}`;
  }, [kind, points, base, axis, height]);

  const picture = kind === 'tempo';
  const line = picture ? Colors.white : colors.textPrimary;
  const edge = picture ? Colors.overlaySoft : colors.control;
  const middle = yOf('tempo', 1, height);
  const lines = !picture ? [] : guides ? GUIDE_LABELS.map((g) => yOf('tempo', g.value, height)) : [middle];
  return (
    <>
      <Svg width={axis.width} height={height} style={StyleSheet.absoluteFill}>
        {lines.map((y) => (
          <Line key={y} x1={0} x2={axis.width} y1={y} y2={y} stroke={Colors.white} strokeDasharray="2 4" opacity={0.7} />
        ))}
        <Path d={path} fill="none" stroke={edge} strokeWidth={LINE_EDGE} strokeLinejoin="round" />
        <Path d={path} fill="none" stroke={line} strokeWidth={LINE} strokeLinejoin="round" />
        {points.map((p, i) => {
          if (p.ms < axis.startMs || p.ms > axis.endMs) return null;
          const on = i === selected;
          const size = on ? TrimLayout.curvePointOn : TrimLayout.curvePoint;
          const x = xOf(axis, p.ms);
          const y = yOf(kind, p.value, height);
          const paint = { fill: on ? colors.accent : Colors.white, stroke: on ? Colors.white : colors.accent, strokeWidth: 3 };
          return p.hard
            ? <Rect key={i} x={x - size / 2} y={y - size / 2} width={size} height={size} rx={2} {...paint} />
            : <Circle key={i} cx={x} cy={y} r={size / 2} {...paint} />;
        })}
      </Svg>
      {guides ? GUIDE_LABELS.map((g) => (
        <Text key={g.label} style={[styles.guide, { top: yOf('tempo', g.value, height) - FontSize.xs * 1.4 }]}>{g.label}</Text>
      )) : null}
    </>
  );
});

const styles = StyleSheet.create({
  pictures: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  picture: { flex: 1, height: '100%' },
  guide: {
    position: 'absolute', right: TrimLayout.curveInset + Space.xs, color: Colors.white,
    fontFamily: Fonts.semibold, fontSize: FontSize.xs, lineHeight: FontSize.xs * 1.4,
  },
});
