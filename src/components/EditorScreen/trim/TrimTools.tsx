/**
 * "Trimmen" (#418): the sub-tabs "Zeitleiste" (tracks, length, runs of a GIF, direction, curves)
 * and "Ton"; on tablets both stand one below the other as cards.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { noticeMs } from '../../../app/noticeTime';
import { FilmStrip, SpeakerHigh } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, ToolGrid } from '../../../theme';
import type { CurvePoint, LoadedMedia, LoopRange } from '../../../types';
import { EditorButton, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { SoundTab } from '../sound/SoundTab';
import { chosenRuns, runAt, runsIn, takeRuns } from './loopRuns';
import type { Run } from './playbackMath';
import { CurveRow } from './CurveRow';
import { SeamCheck } from './SeamCheck';
import { DirectionRow, NoRunsRow, RunsRow, SoundTrackRow, UpperRow, type LowerRow } from './TimelineRows';
import { TimelineTracks, type TimelineProps } from './TimelineTracks';
import { useCurves } from './useCurves';
import type { TimelineTrack } from './TrimStrip';
import type { LoopSearch } from './useAutoLoop';

interface TrimToolsProps extends TimelineProps {
  media: LoadedMedia;
  /** Tempo of the whole clip, and its points in "Kurven". */
  speedMultiplier: number;
  onSelectSpeed: (speed: number) => void;
  tempoPoints: CurvePoint[];
  onTempoPoints: (points: CurvePoint[]) => void;
  /** "Rückwärts": the frames run backwards. */
  reverse: boolean;
  onChangeRun: (run: Run) => void;
  /** "Standbild": the frame under the white line becomes the sticker's picture. */
  onMakeStill: (atMs: number) => void;
  stillBusy: boolean;
  loops: LoopSearch;
}

type TrimTab = 'timeline' | 'sound';

const ICON = 15;

export function TrimTools(props: TrimToolsProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  const [tab, setTab] = useState<TrimTab>('timeline');
  /** "Eigener Ton" is open without a sound yet; also asked for from the timeline. */
  const [adding, setAdding] = useState(false);
  const timeline = <Timeline {...props} onOwnSound={() => { setAdding(true); setTab('sound'); }} />;
  const sound = <SoundTab sound={props.sound} stickerMs={props.trimEndMs - props.trimStartMs} adding={adding} onAdding={setAdding} />;
  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Zeitleiste" icon={(c) => <FilmStrip size={ICON} color={c} />}>{timeline}</ToolCard>
        <ToolCard title="Ton" icon={(c) => <SpeakerHigh size={ICON} color={c} />}>{sound}</ToolCard>
      </ToolCardGrid>
    );
  }
  const tint = (selected: boolean) => (selected ? colors.accent : colors.textSecondary);
  return (
    <View style={styles.stack}>
      <SegmentedTabs shape="control" height={ToolGrid.headHeight} value={tab} onChange={setTab} options={[
        { value: 'timeline', label: 'Zeitleiste', icon: (on) => <FilmStrip size={ICON} color={tint(on)} weight="bold" /> },
        { value: 'sound', label: 'Ton', icon: (on) => <SpeakerHigh size={ICON} color={tint(on)} weight="bold" /> },
      ]} />
      {tab === 'timeline' ? timeline : sound}
    </View>
  );
}

function Timeline({ onOwnSound, ...p }: TrimToolsProps & { onOwnSound: () => void }) {
  const { loops, sound } = p;
  const [row, setRow] = useState<LowerRow>('direction');
  const [seam, setSeam] = useState(false);
  const curves = useCurves({
    tempo: { speed: p.speedMultiplier, onSpeed: p.onSelectSpeed, points: p.tempoPoints, onPoints: p.onTempoPoints }, sound,
  });
  const runs = loops.loop ? runsIn(loops.loop, p.durationMs) : [];
  const found = row === 'runs' && loops.status === 'found';
  const notFound = row === 'runs' && loops.status === 'none';
  const chosen = chosenRuns(runs, p.trimStartMs, p.trimEndMs);

  const inviting = row === 'curves' && !curves.marked;
  const [noticeGone, setNoticeGone] = useState(false);
  useEffect(() => {
    if (!notFound && !inviting) return;
    const t = setTimeout(() => setNoticeGone(true), noticeMs('long'));
    return () => { clearTimeout(t); setNoticeGone(false); };
  }, [notFound, inviting]);

  const take = (range: LoopRange | null) => {
    if (!range) return;
    haptic('snap');
    p.onChangeRange(range.startMs, range.endMs);
  };
  const toggleRuns = () => {
    if (row === 'runs') {
      setRow('direction');
      return;
    }
    setRow('runs');
    // The untouched clip may happen to be whole runs; "1 Durchlauf" still means one.
    const untouched = p.trimStartMs <= 0 && p.trimEndMs >= p.durationMs;
    if (loops.status !== 'found') loops.search();
    else if (!chosen || untouched) take(takeRuns(runs, runAt(runs, p.trimStartMs), 1));
  };
  const selectTrack = (track: TimelineTrack) => {
    if (track === 'picture') setRow((r) => (r === 'sound' ? 'direction' : r));
    else if (sound.source === 'off') onOwnSound();
    else setRow('sound');
  };

  const run = { playback: p.playback, reverse: p.reverse };
  let lower;
  if (row === 'curves') lower = <CurveRow curves={curves} />;
  else if (row === 'sound' && sound.source !== 'off') {
    lower = <SoundTrackRow sound={sound} onOwnSound={onOwnSound} onRemoved={() => setRow('direction')} />;
  } else if (found) {
    lower = <RunsRow runs={runs} startMs={p.trimStartMs} endMs={p.trimEndMs} onTake={take} onSeam={() => setSeam(true)} />;
  } else if (notFound) {
    lower = <NoRunsRow onSearchHere={() => loops.search(p.parkedMs ?? p.playheadMs)} onKeep={() => setRow('direction')} />;
  } else lower = <DirectionRow run={run} onChange={p.onChangeRun} />;

  return (
    <View style={styles.stack}>
      <TimelineTracks {...p} runs={found ? runs : []} onPickRun={(i) => take(takeRuns(runs, i, 1))}
        onSelectTrack={selectTrack} curves={row === 'curves' ? curves : null}
        notice={noticeGone ? null : notFound ? 'Keine Wiederholung gefunden' : inviting ? 'Tippen setzt einen Punkt' : null} />
      {p.fine ? (
        <ToolRow label="30 fps">
          <EditorButton label="Fertig" onPress={() => { p.onScrubChange(null); p.onFineChange(null); }} />
        </ToolRow>
      ) : seam && found ? (
        <SeamCheck media={p.media} startMs={p.trimStartMs} endMs={p.trimEndMs} fits={chosen !== null}
          onChangeRange={p.onChangeRange} onDone={() => setSeam(false)} />
      ) : (
        <>
          <UpperRow startMs={p.trimStartMs} endMs={p.trimEndMs} speed={p.meanSpeed} curves={curves} playback={p.playback}
            row={row} onRow={setRow} loops={loops} onRuns={toggleRuns}
            onStill={() => p.onMakeStill(p.parkedMs ?? p.playheadMs)} stillBusy={p.stillBusy} />
          {lower}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
});
