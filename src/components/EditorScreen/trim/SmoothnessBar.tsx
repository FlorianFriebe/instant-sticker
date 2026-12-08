/** How smooth the trimmed clip will be saved: a thin colour line under the strip and a dot with one word. */
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { Playback } from '../../../types';
import { formatSeconds } from '../crop/editorFormat';
import { smoothLimitsMs, smoothnessOf, smoothSegments, type Smoothness } from './smoothMath';

interface SmoothnessProps {
  durationMs: number;
  startMs: number;
  endMs: number;
  speed: number;
  playback: Playback;
}

const LABEL: Record<Smoothness, string> = { smooth: 'flüssig', ok: 'geht so', choppy: 'ruckelt' };

function useTone(): Record<Smoothness, string> {
  const { colors } = useTheme();
  return { smooth: colors.success, ok: colors.warning, choppy: colors.danger };
}

/**
 * Thin traffic-light line under the trim filmstrip: from the start handle, green as far
 * as the sticker stays smooth, then yellow, then red. Shows before you drag where
 * the end handle should stay (WhatsApp fits about 60 frames into 500 KB).
 */
export function SmoothnessLine({ durationMs, startMs, endMs, speed, playback }: SmoothnessProps) {
  const { colors } = useTheme();
  const tone = useTone();
  const segments = smoothSegments(durationMs, startMs, speed, playback);
  const { smoothMs, okMs } = smoothLimitsMs(speed, playback);
  const now = smoothnessOf(endMs - startMs, speed, playback);
  return (
    <View
      style={[styles.track, { backgroundColor: colors.segment }]}
      accessible
      accessibilityLabel={`Läuft ${LABEL[now]}. Flüssig bis ${formatSeconds(smoothMs)}, geht so bis ${formatSeconds(okMs)}.`}
    >
      {segments.map((s) => (
        <View
          key={s.level}
          style={[styles.piece, { left: `${s.leftPct}%`, width: `${s.widthPct}%`, backgroundColor: tone[s.level] }]}
        />
      ))}
    </View>
  );
}

/** Dot and word ("flüssig", "geht so", "ruckelt") for the clip as it is now. */
export function SmoothnessBadge({ startMs, endMs, speed, playback }: Omit<SmoothnessProps, 'durationMs'>) {
  const { colors } = useTheme();
  const tone = useTone();
  const now = smoothnessOf(endMs - startMs, speed, playback);
  return (
    <View style={styles.now}>
      <View style={[styles.dot, { backgroundColor: tone[now] }]} />
      <Text style={[styles.nowText, { color: colors.textPrimary }]}>{LABEL[now]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 3, borderRadius: Radii.hair, overflow: 'hidden', marginHorizontal: Space.md, marginTop: -Space.sm },
  piece: { position: 'absolute', top: 0, bottom: 0 },
  now: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  dot: { width: 8, height: 8, borderRadius: Radii.pill },
  nowText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
