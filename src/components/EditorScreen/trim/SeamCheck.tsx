/**
 * "Naht prüfen" (#418): the last and the first picture of the sticker side by side, each moved by
 * exactly one frame with ‹ ›, so the loop closes without a jump.
 */
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { CaretLeft, CaretRight, CheckCircle } from '../../../icons';
import { WaStickerBridge } from '../../../native/waSticker';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, ToolGrid } from '../../../theme';
import type { LoadedMedia } from '../../../types';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { FRAME_MS, moveEdge, type Edge } from './trimMath';

interface SeamCheckProps {
  media: LoadedMedia;
  startMs: number;
  endMs: number;
  /** The handles take in whole runs, so end and start belong together. */
  fits: boolean;
  onChangeRange: (startMs: number, endMs: number) => void;
  onDone: () => void;
}

const ICON = 16;
/** Tapping ‹ › quickly asks for a picture only after the last tap. */
const LOAD_DELAY_MS = 120;

function useFrame(media: LoadedMedia, atMs: number): string | null {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      WaStickerBridge.getCropLoupeFrame(media.uri, media.kind, Math.max(0, Math.round(atMs)))
        .then((frame) => { if (live && frame) setUri(frame); })
        .catch(() => {});
    }, LOAD_DELAY_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [media.uri, media.kind, atMs]);
  return uri;
}

export function SeamCheck({ media, startMs, endMs, fits, onChangeRange, onDone }: SeamCheckProps) {
  const { colors } = useTheme();
  const last = useFrame(media, endMs - FRAME_MS);
  const first = useFrame(media, startMs);
  const step = (edge: Edge, dir: -1 | 1) => {
    const from = edge === 'start' ? startMs : endMs;
    onChangeRange(...moveEdge(edge, from + dir * FRAME_MS, startMs, endMs, media.durationMs));
  };
  const steps = (edge: Edge) => {
    const name = edge === 'start' ? 'Anfang' : 'Ende';
    return (
      <View style={styles.steps}>
        <EditorButton square grow={false} accessibilityLabel={`${name} ein Bild zurück`}
          icon={(c) => <CaretLeft size={ICON} color={c} weight="bold" />} onPress={() => step(edge, -1)} />
        <EditorButton square grow={false} accessibilityLabel={`${name} ein Bild vor`}
          icon={(c) => <CaretRight size={ICON} color={c} weight="bold" />} onPress={() => step(edge, 1)} />
      </View>
    );
  };
  const picture = (uri: string | null, name: string) => (
    <View style={[styles.picture, { backgroundColor: colors.thumb }]} accessible accessibilityLabel={name}>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
    </View>
  );
  return (
    <View style={styles.row}>
      {steps('end')}
      {picture(last, 'Letztes Bild')}
      <View style={styles.middle}>
        <View style={styles.verdict}>
          {fits ? <CheckCircle size={ICON} color={colors.success} weight="fill" /> : null}
          <Text numberOfLines={2} style={[styles.text, { color: colors.textPrimary }]}>
            {fits ? 'Ende passt zum Anfang' : 'Sehen beide fast gleich aus?'}
          </Text>
        </View>
        <EditorButton grow={false} label="Fertig" onPress={onDone} />
      </View>
      {picture(first, 'Erstes Bild')}
      {steps('start')}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: ToolGrid.twoRows, flexDirection: 'row', gap: Control.gap },
  steps: { justifyContent: 'space-between' },
  picture: { width: ToolGrid.twoRows, height: ToolGrid.twoRows, borderRadius: Radii.control, overflow: 'hidden' },
  middle: { flex: 1, minWidth: 0, justifyContent: 'space-between' },
  verdict: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.xs },
  text: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
});
