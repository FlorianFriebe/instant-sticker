/** The waveform of a sound, lined up with the pictures above it; "Kein Ton" when there is none. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii } from '../../../theme';
import type { SoundInfo } from '../../../types';
import { Text } from '../../ui/Text';
import { waveBars } from './soundTrackMath';

interface SoundWaveProps {
  info: SoundInfo | null;
  shiftMs: number;
  videoDurationMs: number;
  width: number;
  height: number;
  color: string;
}

/** Air above and below the tallest bar. */
const AIR = 8;

/** Memoised: the strip redraws with every step of the white line, the bars stay. */
export const SoundWave = React.memo(function SoundWave({ info, shiftMs, videoDurationMs, width, height, color }: SoundWaveProps) {
  const { colors } = useTheme();
  if (!info?.hasSound) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Kein Ton</Text>
      </View>
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {waveBars(info.peaks, info.durationMs, shiftMs, videoDurationMs, width).map((bar, i) => {
        const h = Math.max(2, bar.peak * (height - AIR));
        return (
          <View key={i} style={[styles.bar, {
            left: bar.left, width: bar.width, height: h, top: (height - h) / 2, backgroundColor: color,
          }]} />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  bar: { position: 'absolute', borderRadius: Radii.hair },
  empty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
