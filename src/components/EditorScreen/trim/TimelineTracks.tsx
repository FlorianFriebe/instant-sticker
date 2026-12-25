/**
 * The timeline of "Trimmen" (#418): play and speaker, picture track and sound track with their
 * handles and chain, the marks of the GIF's runs and the line that shows how long stays smooth.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { Pause, Play, Plus, SpeakerHigh, SpeakerSlash } from '../../../icons';
import { haptic, IconSwap } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import type { LoopRange, Playback } from '../../../types';
import { ChainButton, EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { SoundLane, SoundWave } from '../sound/SoundLane';
import type { StickerSound } from '../sound/useStickerSound';
import { CurveView } from './CurveView';
import { RunMarks } from './RunMarks';
import { SmoothnessLine } from './SmoothnessBar';
import { TrimStrip, type TimelineTrack, type TrimEdge } from './TrimStrip';
import type { Curves } from './useCurves';
import { edgeAtPlayhead } from './trimMath';

export interface TimelineProps {
  durationMs: number;
  trimStartMs: number;
  trimEndMs: number;
  playheadMs: number;
  thumbnails: string[];
  onChangeRange: (startMs: number, endMs: number) => void;
  onScrubChange: (ms: number | null) => void;
  /** Mean tempo of the trimmed range. */
  meanSpeed: number;
  playback: Playback;
  fine: TrimEdge | null;
  onFineChange: (edge: TrimEdge | null) => void;
  /** Playhead stopped by the user; null while playing. */
  parkedMs: number | null;
  onPark: (ms: number | null) => void;
  sound: StickerSound;
}

interface TimelineTracksProps extends TimelineProps {
  /** Runs to mark, or none. */
  runs: LoopRange[];
  onPickRun: (index: number) => void;
  onSelectTrack: (track: TimelineTrack) => void;
  /** "Kurven" is open: the range fills the timeline and shows its curves. */
  curves: Curves | null;
  /** Short message over the tracks. */
  notice: string | null;
}

const TRACKS = 2 * TrimLayout.trackHeight + TrimLayout.trackGap;
const ICON = 16;

export function TimelineTracks({ runs, onPickRun, onSelectTrack, curves, notice, ...p }: TimelineTracksProps) {
  const { colors } = useTheme();
  const [laneWidth, setLaneWidth] = useState(0);
  const soundTrackProgress = useSharedValue(1);
  const { sound, parkedMs: parked } = p;
  const soundOn = sound.source !== 'off';
  const { linked } = sound.placement;
  /** Without a sound the picture track takes the height of both. */
  const pictureOnly = curves !== null && !soundOn;
  const cut = (edge: TrimEdge) => {
    if (parked === null) return;
    const [start, end] = edgeAtPlayhead(edge, parked, p.trimStartMs, p.trimEndMs, p.durationMs);
    haptic('snap');
    p.onChangeRange(start, end);
    p.onPark(null);
  };

  const laneNode = !soundOn ? (
    sound.checkingOwnSound ? null : (
      <View style={[styles.add, { borderColor: colors.textSecondary }]}>
        <Plus size={ICON - 3} color={colors.textSecondary} weight="bold" />
        <Text numberOfLines={1} style={[styles.addText, { color: colors.textSecondary }]}>Eigenen Ton hinzufügen</Text>
      </View>
    )
  ) : linked && laneWidth > 0 && sound.laneInfo ? (
    <SoundWave info={sound.laneInfo} shiftMs={sound.placement.shiftMs} videoDurationMs={p.durationMs} width={laneWidth}
      height={TrimLayout.trackHeight} activeFromMs={p.trimStartMs} activeToMs={p.trimEndMs} silent={sound.silenced} />
  ) : null;

  return (
    <View style={styles.block}>
      <View style={styles.row}>
        {!p.fine ? (
          <View style={styles.side}>
            <EditorButton grow={false} style={[styles.sideButton, pictureOnly && styles.sideTall]}
              accessibilityLabel={parked === null ? 'Pause' : 'Abspielen'}
              onPress={() => p.onPark(parked === null ? Math.max(p.trimStartMs, Math.min(p.playheadMs, p.trimEndMs)) : null)}
              icon={(c) => (
                <IconSwap iconKey={parked === null ? 'pause' : 'play'} effect="spin">
                  {parked === null ? <Pause size={ICON} color={c} weight="fill" /> : <Play size={ICON} color={c} weight="fill" />}
                </IconSwap>
              )}
            />
            {pictureOnly ? null : <EditorButton grow={false} role="switch" style={styles.sideButton} disabled={!soundOn}
              accessibilityLabel={sound.silenced ? 'Ton im Sticker an' : 'Ton im Sticker aus'}
              onPress={sound.toggleSilenced}
              icon={(c) => (
                <IconSwap iconKey={sound.silenced || !soundOn ? 'muted' : 'unmuted'} effect="spin">
                  {sound.silenced || !soundOn
                    ? <SpeakerSlash size={ICON} color={c} weight="bold" />
                    : <SpeakerHigh size={ICON} color={colors.accent} weight="bold" />}
                </IconSwap>
              )}
            />}
          </View>
        ) : null}
        <View style={styles.tracks} onLayout={(e) => setLaneWidth(e.nativeEvent.layout.width)}>
          {curves ? (
            <CurveView curves={curves} sound={sound} startMs={p.trimStartMs} endMs={p.trimEndMs} clip={{
              durationMs: p.durationMs, thumbnails: p.thumbnails, playheadMs: parked ?? p.playheadMs,
              onScrubChange: p.onScrubChange, onPark: p.onPark,
            }} />
          ) : (
            <>
              <TrimStrip
                height={TRACKS}
                durationMs={p.durationMs}
                startMs={p.trimStartMs}
                endMs={p.trimEndMs}
                playheadMs={p.playheadMs}
                thumbnails={p.thumbnails}
                onChangeRange={p.onChangeRange}
                onScrubChange={p.onScrubChange}
                fine={p.fine}
                onFineChange={p.onFineChange}
                parkedMs={parked}
                onPark={p.onPark}
                onCut={cut}
                lane={p.fine ? undefined : { linked: linked && soundOn, node: laneNode }}
                soundTrackProgress={soundTrackProgress}
                onSelectTrack={onSelectTrack}
              />
              {soundOn && !linked && !p.fine ? (
                <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
                  <SoundLane info={sound.laneInfo} placement={sound.placement} videoDurationMs={p.durationMs} silent={sound.silenced}
                    onSlide={sound.slide} onMoveEdge={sound.moveEdge} onTap={() => onSelectTrack('sound')} />
                </View>
              ) : null}
              {!p.fine ? <RunMarks runs={runs} durationMs={p.durationMs} width={laneWidth} height={TRACKS} onPick={onPickRun} /> : null}
              {soundOn && !p.fine ? (
                <ChainButton locked={linked} onToggle={sound.toggleLinked} size={TrimLayout.chain} style={styles.chain}
                  accessibilityLabel={linked ? 'Ton vom Video lösen' : 'Ton an das Video koppeln'} />
              ) : null}
            </>
          )}
          {notice ? (
            <View pointerEvents="none" style={styles.noticeWrap}>
              <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: colors.inverse }]}>
                <Text style={[styles.noticeText, { color: colors.inverseText }]}>{notice}</Text>
              </View>
            </View>
          ) : null}
        </View>
      </View>
      <View style={p.fine ? null : styles.line}>
        <SmoothnessLine durationMs={p.durationMs} startMs={p.trimStartMs} speed={p.meanSpeed} playback={p.playback} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { height: TrimLayout.tracksHeight, justifyContent: 'space-between' },
  row: { flexDirection: 'row', gap: Control.gap },
  side: { gap: TrimLayout.trackGap },
  sideTall: { height: TRACKS },
  sideButton: { width: Control.height, height: TrimLayout.trackHeight, paddingHorizontal: 0 },
  tracks: { flex: 1, minWidth: 0, height: TRACKS },
  chain: { position: 'absolute', left: Space.xxs, top: TrimLayout.trackHeight + TrimLayout.trackGap / 2 - TrimLayout.chain / 2 },
  line: { marginLeft: Control.height + Control.gap },
  add: {
    ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.xs,
    borderWidth: 1, borderStyle: 'dashed', borderRadius: Radii.md,
  },
  addText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  noticeWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  notice: { borderRadius: Radii.pill, paddingHorizontal: Space.md, paddingVertical: Space.xs },
  noticeText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
