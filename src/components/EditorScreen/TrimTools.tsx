import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Space } from '../../theme';
import { VideoTrimmer } from '../VideoTrimmer';
import { SPEED_OPTIONS } from './editorOptions';
import { toolStyles } from './toolStyles';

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

/** Filmstrip trimmer (for clips > 0.5 s) and playback speed. */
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
}) => (
  <View style={styles.trimPanel}>
    {durationMs > 500 && (
      <VideoTrimmer
        durationMs={durationMs}
        startMs={trimStartMs}
        endMs={trimEndMs}
        playheadMs={playheadMs}
        thumbnails={thumbnails}
        onChangeRange={onChangeRange}
        onScrubChange={onScrubChange}
      />
    )}
    <View style={styles.speedRow}>
      <Text style={toolStyles.subLabel}>Tempo</Text>
      {SPEED_OPTIONS.map((sp) => {
        const active = speedMultiplier === sp.value;
        return (
          <Pressable
            key={sp.label}
            onPress={() => onSelectSpeed(sp.value)}
            style={[toolStyles.chip, active && toolStyles.chipActive]}
          >
            <Text
              style={[toolStyles.chipText, active && toolStyles.chipTextActive]}
            >
              {sp.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);

const styles = StyleSheet.create({
  trimPanel: {
    gap: Space.sm,
  },
  speedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
