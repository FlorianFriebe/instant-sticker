import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { Playback } from '../../../types';
import { formatSeconds } from '../crop/editorFormat';
import { smoothLimitsMs, smoothnessOf, smoothSegments, type Smoothness } from './smoothMath';

interface SmoothnessBarProps {
  durationMs: number;
  startMs: number;
  endMs: number;
  speed: number;
  playback: Playback;
}

const LABEL: Record<Smoothness, string> = { smooth: 'flüssig', ok: 'geht so', choppy: 'ruckelt' };

/**
 * Traffic-light bar under the trim filmstrip: from the start handle, green as far
 * as the sticker stays smooth, then yellow, then red. Shows before you drag where
 * the end handle should stay (WhatsApp fits about 60 frames into 500 KB).
 */
export function SmoothnessBar({ durationMs, startMs, endMs, speed, playback }: SmoothnessBarProps) {
  const { colors } = useTheme();
  const tone: Record<Smoothness, string> = { smooth: colors.success, ok: colors.warning, choppy: colors.danger };
  const segments = smoothSegments(durationMs, startMs, speed, playback);
  const { smoothMs, okMs } = smoothLimitsMs(speed, playback);
  const now = smoothnessOf(endMs - startMs, speed, playback);
  return (
    <View
      style={styles.stack}
      accessible
      accessibilityLabel={`Läuft ${LABEL[now]}. Flüssig bis ${formatSeconds(smoothMs)}, geht so bis ${formatSeconds(okMs)}.`}
    >
      <View style={[styles.track, { backgroundColor: colors.segment }]}>
        {segments.map((s) => (
          <View
            key={s.level}
            style={[styles.piece, { left: `${s.leftPct}%`, width: `${s.widthPct}%`, backgroundColor: tone[s.level] }]}
          />
        ))}
      </View>
      <View style={styles.row}>
        <Text style={[styles.caption, { color: colors.textSecondary }]}>
          {`flüssig bis ${formatSeconds(smoothMs)} · geht so bis ${formatSeconds(okMs)}`}
        </Text>
        <View style={styles.now}>
          <View style={[styles.dot, { backgroundColor: tone[now] }]} />
          <Text style={[styles.nowText, { color: colors.textPrimary }]}>{LABEL[now]}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Space.xs, marginTop: -Space.sm },
  track: { height: 4, borderRadius: Radii.hair, overflow: 'hidden' },
  piece: { position: 'absolute', top: 0, bottom: 0 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Space.sm },
  caption: { flex: 1, fontFamily: Fonts.regular, fontSize: FontSize.xs },
  now: { flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  dot: { width: 8, height: 8, borderRadius: Radii.pill },
  nowText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
