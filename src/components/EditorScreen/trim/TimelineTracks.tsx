/**
 * The timeline of "Trimmen" (#418, #460): play and speaker on the left, picture and sound track in one
 * card with common handles, or each with its own while the chain on the right is open.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinkSimple, LinkSimpleBreak, Pause, Play, Plus, SpeakerHigh, SpeakerSlash } from '../../../icons';
import { IconSwap } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import type { LoopRange, Playback } from '../../../types';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { SoundLane } from '../sound/SoundLane';
import type { StickerSound } from '../sound/useStickerSound';
import { CurveView } from './CurveView';
import { RunMarks } from './RunMarks';
import { TrimStrip, type TimelineTrack } from './TrimStrip';
import type { Curves } from './useCurves';
import { type Edge, edgeOf, type FineHandle, handleOf, isSoundHandle } from './trimMath';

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
  /** Handle "Feinschnitt" sets, or null while it is closed. */
  fine: FineHandle | null;
  onFineChange: (handle: FineHandle | null) => void;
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

export function TimelineTracks({ runs, onPickRun, onSelectTrack, curves, notice, fine, ...p }: TimelineTracksProps) {
  const { colors } = useTheme();
  const [laneWidth, setLaneWidth] = useState(0);
  const [soundHeld, setSoundHeld] = useState(false);
  const { sound, parkedMs: parked } = p;
  const soundOn = sound.source !== 'off';
  const { linked } = sound.placement;
  /** Without a sound the picture track takes the height of both. */
  const pictureOnly = curves !== null && !soundOn;
  const stopped = parked !== null || fine !== null;
  const playOrPause = () => {
    if (fine) p.onFineChange(null);
    p.onPark(stopped ? null : Math.max(p.trimStartMs, Math.min(p.playheadMs, p.trimEndMs)));
  };
  const holdSound = (edge: Edge | null) => {
    setSoundHeld(edge !== null);
    if (edge) p.onScrubChange(edge === 'start' ? sound.placement.fromMs : sound.placement.toMs);
    else if (!fine) p.onScrubChange(null);
  };
  const moveSound = (edge: Edge, ms: number) => {
    sound.moveEdge(edge, ms);
    p.onScrubChange(Math.min(p.trimEndMs, Math.max(p.trimStartMs, ms)));
  };

  return (
    <View style={styles.row}>
      <View style={styles.side}>
        <EditorButton grow={false} style={[styles.sideButton, pictureOnly && styles.tall]}
          accessibilityLabel={stopped ? 'Abspielen' : 'Pause'} onPress={playOrPause}
          icon={(c) => (
            <IconSwap iconKey={stopped ? 'play' : 'pause'} effect="spin">
              {stopped ? <Play size={ICON} color={c} weight="fill" /> : <Pause size={ICON} color={c} weight="fill" />}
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
              fine={{ open: fine !== null, edge: fine && !isSoundHandle(fine) ? edgeOf(fine) : null }}
              onFineChange={p.onFineChange}
              parkedMs={parked}
              onPark={p.onPark}
              sound={soundOn && linked ? { info: sound.laneInfo, shiftMs: sound.placement.shiftMs, silent: sound.silenced } : null}
              pictureOnly={!soundOn || !linked}
              hideLine={soundHeld}
              onSelectTrack={onSelectTrack}
            >
              {soundOn && !linked ? (
                <SoundLane info={sound.laneInfo} placement={sound.placement} videoDurationMs={p.durationMs} silent={sound.silenced}
                  onSlide={sound.slide} onMoveEdge={moveSound} onTap={() => onSelectTrack('sound')} onHold={holdSound}
                  fine={{ open: fine !== null, edge: fine && isSoundHandle(fine) ? edgeOf(fine) : null }}
                  onFine={(edge) => p.onFineChange(handleOf(edge, true))} />
              ) : null}
              {!soundOn && !sound.checkingOwnSound ? (
                <View pointerEvents="none" style={[styles.add, { borderColor: colors.textSecondary }]}>
                  <Plus size={ICON - 3} color={colors.textSecondary} weight="bold" />
                  <Text numberOfLines={1} style={[styles.addText, { color: colors.textSecondary }]}>Eigenen Ton hinzufügen</Text>
                </View>
              ) : null}
            </TrimStrip>
            <RunMarks runs={runs} durationMs={p.durationMs} width={laneWidth} height={TRACKS} onPick={onPickRun} />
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
      {soundOn ? (
        <EditorButton grow={false} role="switch" selected={linked}
          style={[styles.sideButton, styles.tall, { backgroundColor: linked ? colors.accentSurface : colors.control }]}
          accessibilityLabel={linked ? 'Ton vom Video lösen' : 'Ton an das Video koppeln'} onPress={sound.toggleLinked}
          icon={() => (
            <IconSwap iconKey={linked ? 'linked' : 'open'} effect="spin">
              {linked
                ? <LinkSimple size={ICON} color={colors.accentText} weight="bold" />
                : <LinkSimpleBreak size={ICON} color={colors.textPrimary} weight="bold" />}
            </IconSwap>
          )}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: TrimLayout.tracksHeight, flexDirection: 'row', gap: Control.gap },
  side: { gap: TrimLayout.trackGap },
  sideButton: { width: Control.height, height: TrimLayout.trackHeight, paddingHorizontal: 0 },
  tall: { height: TRACKS },
  tracks: { flex: 1, minWidth: 0, height: TRACKS },
  add: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: TrimLayout.trackHeight,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.xs,
    borderWidth: 1, borderStyle: 'dashed', borderRadius: Radii.control,
  },
  addText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  noticeWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  notice: { borderRadius: Radii.pill, paddingHorizontal: Space.md, paddingVertical: Space.xs },
  noticeText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
