/**The strip of "Trimmen" as drawn: pale pictures and wave of the whole recording, over them the card that is kept. */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Radii, TrimLayout } from '../../../theme';
import type { SoundInfo } from '../../../types';
import { SoundWave } from '../sound/SoundWave';
import { ClipCard } from './ClipCard';
import type { Edge } from './trimMath';

const FRAME = TrimLayout.cardFrame;
const SOUND_TOP = TrimLayout.trackHeight + TrimLayout.trackGap;

/** The video's pictures side by side, or nothing while they load. */
const StripThumbs = React.memo(function StripThumbs({ thumbnails, width }: { thumbnails: string[]; width: number }) {
  return (
    <View style={[styles.thumbs, { width }]}>
      {thumbnails.map((uri, i) => <Image key={`${uri}_${i}`} source={{ uri }} style={styles.thumb} resizeMode="cover" />)}
    </View>
  );
});

/** The sound under the pictures as the strip shows it. */
export interface StripSound {
  info: SoundInfo | null;
  shiftMs: number;
  silent: boolean;
}

interface RangeFramesProps {
  thumbnails: string[];
  width: number;
  height: number;
  durationMs: number;
  startMs: number;
  endMs: number;
  /** Handle held or set in "Feinschnitt". */
  active: Edge | null;
  /** The linked sound: one card through both rows. */
  sound: StripSound | null;
  /** Something else lies in the lower row (open chain, "Eigenen Ton hinzufügen"): only the pictures get the card. */
  pictureOnly: boolean;
}

export function RangeFrames({
  thumbnails, width, height, durationMs, startMs, endMs, active, sound, pictureOnly,
}: RangeFramesProps) {
  const { colors } = useTheme();
  const x = (ms: number) => (ms / durationMs) * width;
  const left = x(startMs);
  const cardWidth = x(endMs) - left;
  const cardHeight = pictureOnly ? TrimLayout.trackHeight : height;
  const pictureHeight = pictureOnly ? TrimLayout.trackHeight - 2 * FRAME : TrimLayout.trackHeight - FRAME;
  const wave = (color: string) => sound ? (
    <SoundWave info={sound.info} shiftMs={sound.shiftMs} videoDurationMs={durationMs} width={width}
      height={TrimLayout.trackHeight} color={color} />
  ) : null;
  return (
    <>
      <View pointerEvents="none" style={[styles.groove, { height: TrimLayout.trackHeight, backgroundColor: colors.control }]}>
        <View style={styles.pale}><StripThumbs thumbnails={thumbnails} width={width} /></View>
      </View>
      {sound ? (
        <View pointerEvents="none" style={[styles.groove, { top: SOUND_TOP, height: TrimLayout.trackHeight, backgroundColor: colors.control }]}>
          {wave(colors.handle)}
        </View>
      ) : null}
      <ClipCard left={left} width={cardWidth} height={cardHeight} muted={sound?.silent} active={active}>
        <View style={[styles.window, { height: pictureHeight }]}>
          <View style={[styles.full, { left: -left - FRAME, width }]}><StripThumbs thumbnails={thumbnails} width={width} /></View>
        </View>
        {sound ? (
          <View style={[styles.full, { top: SOUND_TOP, left: -left, width }]}>{wave(colors.accentOn)}</View>
        ) : null}
      </ClipCard>
    </>
  );
}

const styles = StyleSheet.create({
  groove: { position: 'absolute', left: 0, right: 0, top: 0, borderRadius: Radii.control, overflow: 'hidden' },
  pale: { ...StyleSheet.absoluteFill, opacity: 0.35 },
  thumbs: { height: '100%', flexDirection: 'row' },
  thumb: { flex: 1, height: '100%' },
  window: { position: 'absolute', top: FRAME, left: FRAME, right: FRAME, borderRadius: Radii.sm, overflow: 'hidden' },
  full: { position: 'absolute', top: 0, bottom: 0 },
});
