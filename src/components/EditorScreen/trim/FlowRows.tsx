/** "Ablauf" (#460): direction, how many runs of a GIF and "Endlos", in place of the two button rows. */
import { StyleSheet, View } from 'react-native';
import { ArrowLeft, ArrowRight, ArrowsLeftRight, InfinityIcon } from '../../../icons';
import { Control, Space } from '../../../theme';
import type { LoopRange } from '../../../types';
import { EditorButton } from '../../ui';
import { canTake, chosenRuns, RUN_COUNTS, takeRuns } from './loopRuns';
import { type Direction, DIRECTION_OPTIONS, directionOf, playsOnce, toggleEndless, withDirection, type Run } from './playbackMath';
import { cells } from './rowStyles';

const ICON = 15;

export function DirectionIcon({ direction, color }: { direction: Direction; color: string }) {
  const Glyph = { forward: ArrowRight, backward: ArrowLeft, bounce: ArrowsLeftRight }[direction];
  return <Glyph size={ICON} color={color} weight="bold" />;
}

/** The button that opens the rows; its icons say what is set. */
export function FlowButton({ run, onPress }: { run: Run; onPress: () => void }) {
  const direction = directionOf(run);
  const endless = !playsOnce(run.playback);
  const word = DIRECTION_OPTIONS.find((o) => o.value === direction)!.label;
  return (
    <EditorButton style={cells.one} label="Ablauf" accessibilityLabel={`Ablauf: ${word}${endless ? ', endlos' : ''}`} onPress={onPress}
      icon={(c) => (
        <View style={styles.icons}>
          <DirectionIcon direction={direction} color={c} />
          {endless ? <InfinityIcon size={ICON} color={c} weight="bold" /> : null}
        </View>
      )} />
  );
}

interface FlowRowsProps {
  run: Run;
  onChange: (run: Run) => void;
  /** Runs of the GIF, or none. */
  runs: LoopRange[];
  startMs: number;
  endMs: number;
  onTake: (range: LoopRange) => void;
  onDone: () => void;
}

export function FlowRows({ run, onChange, runs, startMs, endMs, onTake, onDone }: FlowRowsProps) {
  const direction = directionOf(run);
  const chosen = chosenRuns(runs, startMs, endMs);
  return (
    <>
      <View style={cells.row}>
        {DIRECTION_OPTIONS.map((o) => (
          <EditorButton key={o.value} style={cells.one} label={o.label} selected={direction === o.value}
            icon={(c) => <DirectionIcon direction={o.value} color={c} />} onPress={() => onChange(withDirection(run, o.value))} />
        ))}
      </View>
      <View style={cells.row}>
        <EditorButton style={cells.one} role="switch" label="Endlos" selected={!playsOnce(run.playback)}
          icon={(c) => <InfinityIcon size={ICON} color={c} weight="bold" />} onPress={() => onChange(toggleEndless(run))} />
        {runs.length > 1 ? (
          <View style={[cells.one, styles.counts]}>
            {RUN_COUNTS.map((count) => (
              <EditorButton key={count} label={`${count}×`} selected={chosen?.count === count}
                accessibilityLabel={count === 1 ? 'Ein Durchlauf' : `${count} Durchläufe`} disabled={!canTake(runs, count)}
                onPress={() => {
                  const range = takeRuns(runs, chosen?.index ?? 0, count);
                  if (range) onTake(range);
                }} />
            ))}
          </View>
        ) : null}
        <EditorButton style={runs.length > 1 ? cells.one : cells.two} accent label="Fertig" onPress={onDone} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  icons: { flexDirection: 'row', gap: Space.xxs },
  counts: { flexDirection: 'row', gap: Control.gap, paddingHorizontal: 0 },
});
