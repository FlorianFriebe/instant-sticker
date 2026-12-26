/**
 * The two button rows under the timeline (#418), always in four equal columns: length, 1 Durchlauf,
 * Standbild and Kurven; below them the direction, the sound track or the GIF's runs.
 */
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { ArrowCounterClockwise, MagnifyingGlass, Microphone, Repeat, Star, Trash } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize } from '../../../theme';
import type { LoopRange, Playback } from '../../../types';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { CurveIcon } from '../ToolIcons';
import type { StickerSound } from '../sound/useStickerSound';
import { canTake, chosenRuns, RUN_COUNTS, takeRuns } from './loopRuns';
import { DIRECTION_OPTIONS, directionOf, playsOnce, toggleEndless, withDirection, type Run } from './playbackMath';
import type { Curves } from './useCurves';
import { SmoothnessBadge } from './SmoothnessBar';
import { playedMs } from './smoothMath';
import type { LoopSearch } from './useAutoLoop';

/** What the lower row shows. */
export type LowerRow = 'direction' | 'curves' | 'sound' | 'runs';

const ICON = 15;
const CURVE_ICON = 18;
const STAR_MIN_WINDOW = 360;
const seconds = (ms: number, decimals = 1) => (ms / 1000).toFixed(decimals).replace('.', ',');

interface UpperRowProps {
  startMs: number;
  endMs: number;
  /** Mean tempo of the range. */
  speed: number;
  curves: Curves;
  playback: Playback;
  row: LowerRow;
  onRow: (row: LowerRow) => void;
  loops: LoopSearch;
  onRuns: () => void;
  onStill: () => void;
  stillBusy: boolean;
}

export function UpperRow({ startMs, endMs, speed, curves, playback, row, onRow, loops, onRuns, onStill, stillBusy }: UpperRowProps) {
  const { colors } = useTheme();
  // At 360 dp and below the four columns only hold the word.
  const starFits = useWindowDimensions().width > STAR_MIN_WINDOW;
  // A run of a GIF is measured to the frame, so its length shows two decimals.
  const decimals = row === 'runs' ? 2 : 1;
  const clip = seconds(endMs - startMs, decimals);
  const played = seconds(playedMs(endMs - startMs, speed, playback), decimals);
  const searching = loops.status === 'searching';
  return (
    <View style={styles.row}>
      <View style={styles.cell}>
        <View style={styles.length}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.seconds, { color: colors.textPrimary }]}>
            {clip === played ? `${clip} s` : `${clip} → ${played} s`}
          </Text>
          <SmoothnessBadge startMs={startMs} endMs={endMs} speed={speed} playback={playback} />
        </View>
      </View>
      {row === 'curves' ? (
        <EditorButton style={styles.two} label="Zurücksetzen" accessibilityLabel="Tempo und Lautstärke zurücksetzen" disabled={!curves.changed}
          icon={(c) => <ArrowCounterClockwise size={ICON} color={c} weight="bold" />} onPress={curves.reset} />
      ) : (
        <>
          <EditorButton style={styles.cell} label={searching ? 'Sucht …' : '1 Durchlauf'} selected={row === 'runs'} marked={loops.auto && row !== 'runs'}
            disabled={searching} accessibilityLabel={searching ? 'Durchlauf wird gesucht' : '1 Durchlauf'} onPress={onRuns} />
          <EditorButton style={styles.cell} label="Standbild" accessibilityLabel="Dieses Bild als Standbild" disabled={stillBusy}
            icon={starFits ? (c) => <Star size={ICON} color={c} /> : undefined} onPress={onStill} />
        </>
      )}
      <EditorButton style={styles.cell} label="Kurven" selected={row === 'curves'} marked={curves.marked && row !== 'curves'}
        icon={(c) => <CurveIcon size={CURVE_ICON} color={c} />} onPress={() => onRow(row === 'curves' ? 'direction' : 'curves')} />
    </View>
  );
}

export function DirectionRow({ run, onChange }: { run: Run; onChange: (run: Run) => void }) {
  const direction = directionOf(run);
  return (
    <View style={styles.row}>
      {DIRECTION_OPTIONS.map((o) => (
        <EditorButton key={o.value} style={styles.cell} label={o.label} selected={direction === o.value}
          onPress={() => onChange(withDirection(run, o.value))} />
      ))}
      <EditorButton style={styles.cell} role="switch" label="Endlos" selected={!playsOnce(run.playback)}
        icon={(c) => <Repeat size={ICON} color={c} weight="bold" />} onPress={() => onChange(toggleEndless(run))} />
    </View>
  );
}

interface SoundTrackRowProps {
  sound: StickerSound;
  /** The sound was taken away: back to the direction buttons. */
  onRemoved: () => void;
  onOwnSound: () => void;
}

export function SoundTrackRow({ sound, onRemoved, onOwnSound }: SoundTrackRowProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <EditorButton style={styles.cell} accessibilityLabel="Ton löschen"
        icon={() => <Trash size={ICON} color={colors.danger} weight="bold" />}
        onPress={() => { void sound.choose('off'); onRemoved(); }} />
      <EditorButton style={styles.cell} label="Einpassen" accessibilityLabel="Ton in die Länge des Stickers einpassen"
        disabled={!sound.canFit} onPress={sound.fit} />
      <EditorButton style={styles.two} label="Eigener Ton"
        icon={() => <Microphone size={ICON} color={colors.accent} weight="bold" />} onPress={onOwnSound} />
    </View>
  );
}

interface RunsRowProps {
  runs: LoopRange[];
  startMs: number;
  endMs: number;
  onTake: (range: LoopRange) => void;
  onSeam: () => void;
}

export function RunsRow({ runs, startMs, endMs, onTake, onSeam }: RunsRowProps) {
  const chosen = chosenRuns(runs, startMs, endMs);
  return (
    <View style={styles.row}>
      {RUN_COUNTS.map((count) => (
        <EditorButton key={count} style={styles.cell} label={`${count}×`} selected={chosen?.count === count}
          accessibilityLabel={count === 1 ? 'Ein Durchlauf' : `${count} Durchläufe`} disabled={!canTake(runs, count)}
          onPress={() => {
            const range = takeRuns(runs, chosen?.index ?? 0, count);
            if (range) onTake(range);
          }} />
      ))}
      <EditorButton style={styles.cell} label="Naht prüfen" onPress={onSeam} />
    </View>
  );
}

export function NoRunsRow({ onSearchHere, onKeep }: { onSearchHere: () => void; onKeep: () => void }) {
  return (
    <View style={styles.row}>
      <EditorButton style={styles.cell} label="Ab der Linie suchen"
        icon={(c) => <MagnifyingGlass size={ICON} color={c} weight="bold" />} onPress={onSearchHere} />
      <EditorButton style={styles.cell} label="Alles behalten" onPress={onKeep} />
    </View>
  );
}

/** Equal columns whatever stands in them; two columns are both paddings and the gap between them wider. */
const cell: ViewStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, paddingHorizontal: Control.gap };
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  cell,
  two: { ...cell, flexGrow: 2, flexBasis: 5 * Control.gap },
  length: { marginHorizontal: -Control.gap, height: Control.height, justifyContent: 'center' },
  seconds: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
});
