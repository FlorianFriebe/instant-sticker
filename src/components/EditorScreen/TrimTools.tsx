import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Slider } from '../ui';
import { VideoTrimmer } from '../VideoTrimmer';
import { formatClock, formatSeconds, formatSpeed, playbackLengthMs } from './editorFormat';
import { SPEED_MAX, SPEED_MIN, SPEED_STEP, SPEED_TICKS } from './editorOptions';
import { ToolSection } from './ToolSection';

interface TrimToolsProps {
  durationMs: number;
  trimStartMs: number;
  trimEndMs: number;
  playheadMs: number;
  thumbnails: string[];
  onChangeRange: (startMs: number, endMs: number) => void;
  onScrubChange: (ms: number | null) => void;
  speedMultiplier: number;
  onSelectSpeed: (speed: number) => void;
}

/** "Ausschnitt" filmstrip (clips > 0.5 s) and a continuous "Tempo" slider 0.5–2×. */
export const TrimTools: React.FC<TrimToolsProps> = ({
  durationMs,
  trimStartMs,
  trimEndMs,
  playheadMs,
  thumbnails,
  onChangeRange,
  onScrubChange,
  speedMultiplier,
  onSelectSpeed,
}) => {
  const { colors } = useTheme();
  const showTrimmer = durationMs > 500;
  const lengthMs = showTrimmer ? trimEndMs - trimStartMs : durationMs;

  return (
    <View style={styles.stack}>
      {showTrimmer ? (
        <ToolSection
          label="Ausschnitt"
          value={`${formatClock(trimStartMs)} – ${formatClock(trimEndMs)} · ${formatSeconds(lengthMs)}`}
        >
          <VideoTrimmer
            durationMs={durationMs}
            startMs={trimStartMs}
            endMs={trimEndMs}
            playheadMs={playheadMs}
            thumbnails={thumbnails}
            onChangeRange={onChangeRange}
            onScrubChange={onScrubChange}
          />
        </ToolSection>
      ) : null}

      <ToolSection
        label="Tempo"
        value={
          <View style={[styles.badge, { backgroundColor: colors.segment }]}>
            <Text style={[styles.badgeText, { color: colors.accent }]}>{formatSpeed(speedMultiplier)}</Text>
          </View>
        }
      >
        <Slider
          value={speedMultiplier}
          min={SPEED_MIN}
          max={SPEED_MAX}
          step={SPEED_STEP}
          resetValue={1}
          ticks={SPEED_TICKS}
          onChange={onSelectSpeed}
          accessibilityLabel="Tempo"
        />
        <View style={styles.tickLabels}>
          {SPEED_TICKS.map((t) => (
            <Text key={t} style={[styles.tick, { color: colors.textSecondary }]}>
              {formatSpeed(t)}
            </Text>
          ))}
        </View>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Länge danach {formatSeconds(playbackLengthMs(0, lengthMs, speedMultiplier))} · Doppeltippen setzt auf 1×
        </Text>
      </ToolSection>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  badge: { paddingHorizontal: Space.sm + 2, paddingVertical: 3, borderRadius: Radii.pill },
  badgeText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  tickLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -Space.xs },
  tick: { fontFamily: Fonts.medium, fontSize: FontSize.xs },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.xs },
});
