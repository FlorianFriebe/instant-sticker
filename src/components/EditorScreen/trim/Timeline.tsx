/**
 * "Zeitleiste" of "Trimmen" (#460): the tracks and two rows of buttons under them. "Feinschnitt", "Ablauf"
 * and "Kurven" take over those rows in place; a stopped white line offers to cut there.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { noticeMs } from '../../../app/noticeTime';
import { haptic } from '../../../motion';
import { Control } from '../../../theme';
import type { CurvePoint, LoadedMedia, LoopRange } from '../../../types';
import { MIN_SOUND_MS } from '../sound/soundTrackMath';
import { CurveRow } from './CurveRow';
import { FineRows } from './FineRows';
import { FlowRows } from './FlowRows';
import { chosenRuns, runAt, runsIn, takeRuns } from './loopRuns';
import type { Run } from './playbackMath';
import { SeamCheck } from './SeamCheck';
import { SmoothnessGauge } from './SmoothnessGauge';
import { CurvesHead, CutRow, HomeRow, MainRow, NoRunsRow, SoundTrackRow } from './TimelineRows';
import { TimelineTracks, type TimelineProps } from './TimelineTracks';
import type { TimelineTrack } from './TrimStrip';
import {
  type Edge, edgeAtPlayhead, edgeOf, type FineHandle, isSoundHandle, isWhole, moveEdge, wholeRange,
} from './trimMath';
import type { LoopSearch } from './useAutoLoop';
import { useCurves } from './useCurves';

export interface TimelineToolsProps extends TimelineProps {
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
  /** "Eigener Ton": over to the tab with file and microphone. */
  onOwnSound: () => void;
}

/** What the rows under the tracks are about. */
type Panel = 'home' | 'flow' | 'curves' | 'sound';

export function Timeline({ onOwnSound, ...p }: TimelineToolsProps) {
  const { loops, sound, trimStartMs: start, trimEndMs: end, durationMs } = p;
  const [view, setView] = useState<Panel>('home');
  /** "1 Durchlauf" was asked for, so a search without a result says so. */
  const [asked, setAsked] = useState(false);
  const [seam, setSeam] = useState(false);
  const curves = useCurves({
    tempo: { speed: p.speedMultiplier, onSpeed: p.onSelectSpeed, points: p.tempoPoints, onPoints: p.onTempoPoints }, sound,
  });
  const soundOn = sound.source !== 'off';
  const ownHandles = soundOn && !sound.placement.linked;
  /** Without an open chain the sound has no handles of its own. */
  const fine = p.fine && !ownHandles ? edgeOf(p.fine) : p.fine;
  const runs = loops.loop ? runsIn(loops.loop, durationMs) : [];
  const chosen = chosenRuns(runs, start, end);
  const notFound = asked && loops.status === 'none';
  const inviting = view === 'curves' && !curves.marked;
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
  const oneRun = () => {
    if (loops.status === 'found') {
      take(takeRuns(runs, runAt(runs, start), 1));
      return;
    }
    setAsked(true);
    loops.search();
  };
  const showAll = () => {
    const [startMs, endMs] = wholeRange(start, durationMs);
    take({ startMs, endMs });
  };

  const timeOf = (h: FineHandle) => {
    if (isSoundHandle(h)) return edgeOf(h) === 'start' ? sound.placement.fromMs : sound.placement.toMs;
    return h === 'start' ? start : end;
  };
  const openFine = (h: FineHandle | null) => {
    if (h) p.onPark(null);
    p.onFineChange(h);
    p.onScrubChange(h ? timeOf(h) : null);
  };
  const reach = (h: FineHandle): [number, number] => {
    const { fromMs, toMs } = sound.placement;
    if (h === 'soundStart') return [start, toMs - MIN_SOUND_MS];
    if (h === 'soundEnd') return [fromMs + MIN_SOUND_MS, end];
    const at = h === 'start' ? 0 : 1;
    return [moveEdge(edgeOf(h), -Infinity, start, end, durationMs)[at], moveEdge(edgeOf(h), Infinity, start, end, durationMs)[at]];
  };
  const setHandle = (h: FineHandle, ms: number) => {
    if (isSoundHandle(h)) sound.moveEdge(edgeOf(h), ms);
    else p.onChangeRange(...moveEdge(edgeOf(h), ms, start, end, durationMs));
    p.onScrubChange(ms);
  };

  const park = (ms: number | null) => {
    if (ms !== null && view === 'sound') setView('home');
    p.onPark(ms);
  };
  const cut = (edge: Edge) => {
    if (p.parkedMs === null) return;
    haptic('snap');
    p.onChangeRange(...edgeAtPlayhead(edge, p.parkedMs, start, end, durationMs));
    p.onPark(null);
  };
  const selectTrack = (track: TimelineTrack) => {
    if (fine) openFine(null);
    if (track === 'picture') setView((v) => (v === 'sound' ? 'home' : v));
    else if (soundOn) setView('sound');
    else onOwnSound();
  };

  const run = { playback: p.playback, reverse: p.reverse };
  const still = { onStill: () => p.onMakeStill(p.parkedMs ?? p.playheadMs), stillBusy: p.stillBusy };
  const gauge = <SmoothnessGauge startMs={start} endMs={end} speed={p.meanSpeed} playback={p.playback} />;
  let rows;
  if (fine && seam) {
    rows = (
      <SeamCheck media={p.media} startMs={start} endMs={end} fits={chosen !== null} onChangeRange={p.onChangeRange}
        onDone={() => { setSeam(false); openFine(fine); }} />
    );
  } else if (fine) {
    rows = (
      <FineRows handle={fine} atMs={timeOf(fine)} range={reach(fine)} onSet={(ms) => setHandle(fine, ms)} onHandle={openFine}
        soundHandles={ownHandles} onSeam={runs.length > 0 && !isSoundHandle(fine) ? () => { setSeam(true); p.onScrubChange(null); } : undefined}
        onDone={() => openFine(null)} />
    );
  } else if (view === 'flow') {
    rows = (
      <FlowRows run={run} onChange={p.onChangeRun} runs={runs} startMs={start} endMs={end} onTake={take} onDone={() => setView('home')} />
    );
  } else if (view === 'curves') {
    rows = (
      <>
        <CurvesHead curves={curves} gauge={gauge} onClose={() => setView('home')} />
        <CurveRow curves={curves} />
      </>
    );
  } else {
    let lower;
    if (notFound) lower = <NoRunsRow onSearchHere={() => loops.search(p.parkedMs ?? p.playheadMs)} onKeep={() => setAsked(false)} />;
    else if (view === 'sound' && soundOn) lower = <SoundTrackRow sound={sound} onOwnSound={onOwnSound} onClose={() => setView('home')} />;
    else if (p.parkedMs !== null) lower = <CutRow {...still} onCut={cut} onClose={() => p.onPark(null)} />;
    else lower = <HomeRow {...still} curvesMarked={curves.marked} onCurves={() => setView('curves')} gauge={gauge} />;
    rows = (
      <>
        <MainRow onFine={() => openFine('start')} whole={isWhole(start, end, durationMs)}
          searching={asked && loops.status === 'searching'} onWhole={showAll} onOneRun={oneRun} run={run} onFlow={() => setView('flow')} />
        {lower}
      </>
    );
  }

  return (
    <View style={styles.stack}>
      <TimelineTracks {...p} fine={fine} onFineChange={openFine} onPark={park} runs={view === 'flow' && !fine ? runs : []}
        onPickRun={(i) => take(takeRuns(runs, i, 1))} onSelectTrack={selectTrack} curves={view === 'curves' && !fine ? curves : null}
        notice={noticeGone ? null : notFound ? 'Keine Wiederholung gefunden' : inviting ? 'Tippen setzt einen Punkt' : null} />
      {rows}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
});
