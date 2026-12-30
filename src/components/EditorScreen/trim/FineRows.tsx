/**
 * "Feinschnitt" (#460): one handle set frame by frame, on the same screen. ‹ and › move it by one frame
 * (held: on and on), the wheel between them turns with it, and every other handle is one tap away.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CaretLeft, CaretRight, FilmStrip, SpeakerHigh } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { EditorButton, ScrubRuler } from '../../ui';
import { cells } from './rowStyles';
import { edgeOf, type FineHandle, FRAME_MS, HANDLE_NAMES, handleOf, isSoundHandle } from './trimMath';

const ICON = 16;
const SMALL_ICON = 15;
const REPEAT_MS = 90;

interface FineRowsProps {
  handle: FineHandle;
  atMs: number;
  /** Where the handle may stand. */
  range: [number, number];
  onSet: (ms: number) => void;
  onHandle: (handle: FineHandle) => void;
  /** The sound has handles of its own (open chain). */
  soundHandles: boolean;
  /** The GIF's runs are known: "Naht" compares the last and the first picture. */
  onSeam?: () => void;
  onDone: () => void;
}

export function FineRows({ handle, atMs, range, onSet, onHandle, soundHandles, onSeam, onDone }: FineRowsProps) {
  const { colors } = useTheme();
  const sound = isSoundHandle(handle);
  const edge = edgeOf(handle);
  const Track = sound ? SpeakerHigh : FilmStrip;
  return (
    <>
      <FrameWheel key={handle} name={HANDLE_NAMES[handle]} atMs={atMs} range={range} onSet={onSet} />
      <View style={cells.row}>
        {soundHandles ? (
          <EditorButton style={cells.one} label={sound ? 'Ton' : 'Bild'}
            accessibilityLabel={sound ? 'Griffe vom Ton, wechseln zum Bild' : 'Griffe vom Bild, wechseln zum Ton'}
            states={{ count: 2, index: sound ? 1 : 0 }}
            icon={() => <Track size={SMALL_ICON} color={colors.accent} weight="bold" />} onPress={() => onHandle(handleOf(edge, !sound))} />
        ) : null}
        <EditorButton style={cells.one} label="Anfang" selected={edge === 'start'} onPress={() => onHandle(handleOf('start', sound))} />
        <EditorButton style={cells.one} label="Ende" selected={edge === 'end'} onPress={() => onHandle(handleOf('end', sound))} />
        {onSeam ? <EditorButton style={cells.one} label="Naht" accessibilityLabel="Naht prüfen" onPress={onSeam} /> : null}
        <EditorButton style={cells.one} accent label="Fertig" onPress={onDone} />
      </View>
    </>
  );
}

function FrameWheel({ name, atMs, range, onSet }: { name: string; atMs: number; range: [number, number]; onSet: (ms: number) => void }) {
  const first = Math.ceil(range[0] / FRAME_MS - 0.01);
  const last = Math.max(first, Math.floor(range[1] / FRAME_MS + 0.01));
  const frame = Math.min(last, Math.max(first, Math.round(atMs / FRAME_MS)));
  const [opened] = useState(frame);
  const step = (dir: -1 | 1) => {
    const next = Math.min(last, Math.max(first, frame + dir));
    if (next !== frame) onSet(next * FRAME_MS);
  };
  return (
    <View style={cells.row}>
      <StepButton label="Ein Bild zurück" icon={(c) => <CaretLeft size={ICON} color={c} weight="bold" />} onStep={() => step(-1)} />
      <View style={styles.wheel}>
        <ScrubRuler compact min={first} max={last} step={1} stops={[]} value={frame} resetValue={Math.min(last, Math.max(first, opened))}
          onChange={(f) => onSet(f * FRAME_MS)} accessibilityLabel={name}
          format={(f) => `${((f * FRAME_MS) / 1000).toFixed(2).replace('.', ',')} s`} />
      </View>
      <StepButton label="Ein Bild vor" icon={(c) => <CaretRight size={ICON} color={c} weight="bold" />} onStep={() => step(1)} />
    </View>
  );
}

/** One frame per tap; held it keeps going. */
function StepButton({ label, icon, onStep }: { label: string; icon: (color: string) => React.ReactNode; onStep: () => void }) {
  const latest = useRef(onStep);
  useLayoutEffect(() => { latest.current = onStep; });
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (repeat.current) clearInterval(repeat.current);
    repeat.current = null;
  };
  useEffect(() => stop, []);
  return (
    <EditorButton square grow={false} accessibilityLabel={label} icon={icon} onPress={onStep} onPressOut={stop}
      onLongPress={() => { stop(); repeat.current = setInterval(() => latest.current(), REPEAT_MS); }} />
  );
}

const styles = StyleSheet.create({
  wheel: { flex: 1, minWidth: 0, flexDirection: 'row' },
});
