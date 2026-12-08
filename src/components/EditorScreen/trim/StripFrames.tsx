/** Pieces of the trim filmstrip: thumbnail rows (also zoomed with frame ticks), handles and the ‹ › buttons. */
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { CaretLeft, CaretRight } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Space } from '../../../theme';
import { HANDLE, styles } from './trimStripStyles';
import { FRAME_MS } from './trimMath';

interface StripThumbsProps {
  thumbnails: string[];
  /** Width of the whole row (wider than the strip when zoomed). */
  width: number;
  left: number;
}

/** The video thumbnails side by side, or one grey block while they load. */
export function StripThumbs({ thumbnails, width, left }: StripThumbsProps) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={[styles.thumbs, { width, left }]}>
      {thumbnails.length > 0 ? (
        thumbnails.map((uri, i) => (
          <Image key={`${uri}_${i}`} source={{ uri }} style={styles.thumb} resizeMode="cover" />
        ))
      ) : (
        <View style={[styles.thumb, { backgroundColor: colors.thumb }]} />
      )}
    </View>
  );
}

interface ZoomedFramesProps {
  thumbnails: string[];
  /** Visible strip width. */
  width: number;
  /** Zoomed row width (`width * zoom`). */
  contentW: number;
  /** Left of the zoomed row on the strip. */
  offset: number;
  durationMs: number;
}

/** Zoomed thumbnails with a white tick and number on every frame. */
export function ZoomedFrames({ thumbnails, width, contentW, offset, durationMs }: ZoomedFramesProps) {
  const framePx = (FRAME_MS / Math.max(1, durationMs)) * contentW;
  const first = Math.max(0, Math.ceil(-offset / framePx));
  const last = Math.floor((width - offset) / framePx);
  const ticks = [];
  for (let k = first; k <= last && ticks.length < 200; k++) {
    ticks.push(<View key={`t${k}`} style={[styles.frameTick, { left: offset + k * framePx - 1 }]} />);
    ticks.push(
      <Text key={`n${k}`} style={[styles.frameNumber, { left: offset + k * framePx + Space.xs }]}>
        {k + 1}
      </Text>
    );
  }
  return (
    <>
      <StripThumbs thumbnails={thumbnails} width={contentW} left={offset} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {ticks}
      </View>
    </>
  );
}

interface GripProps {
  held: boolean;
  left: number;
  /** Ring around the handle in "Bild für Bild". */
  ring?: boolean;
}

/** Orange start or end handle with two grip lines. */
export function Grip({ held, left, ring = false }: GripProps) {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[
        styles.handle,
        { backgroundColor: colors.accent, left, width: HANDLE },
        held ? styles.handleHeld : null,
        ring ? styles.handleRing : null,
      ]}
    >
      <View style={styles.gripLine} />
      <View style={styles.gripLine} />
    </View>
  );
}

interface StepButtonProps {
  dir: -1 | 1;
  onPress: () => void;
}

/** ‹ or › beside the zoomed strip: one frame back or forward. */
export function StepButton({ dir, onPress }: StepButtonProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Ein Bild zurück' : 'Ein Bild vor'}
      style={[styles.step, { backgroundColor: colors.segment }]}
    >
      {dir < 0 ? (
        <CaretLeft size={18} color={colors.textPrimary} weight="bold" />
      ) : (
        <CaretRight size={18} color={colors.textPrimary} weight="bold" />
      )}
    </PressableScale>
  );
}
