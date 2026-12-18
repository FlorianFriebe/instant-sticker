/**
 * "Trimmen" on one page (#344): picture and sound track with one pair of handles, the range
 * readout with "Standbild", Tempo and Lautstärke side by side, and Ablauf, Richtung and the sound
 * sources in one row.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowLeft, ArrowRight, ArrowsClockwise, ArrowsLeftRight, ArrowLineRight, FilmStrip, Gauge, Pause, Play, SpeakerHigh, SpeakerSlash, Star } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Space, TrimLayout } from '../../../theme';
import type { Playback } from '../../../types';
import { ChainButton, EditorButton, ScrubRuler, ToolCard, ToolCardGrid, ToolRow } from '../../ui';
import { OneColumn, useToolCards } from '../../ui/controlSize';
import { formatSpeed } from '../crop/editorFormat';
import { tabletRowHeight } from '../toolBudget';
import { PLAYBACK_OPTIONS, SPEED_RULER, VOLUME_RULER } from '../editorOptions';
import { SoundLane, SoundWave } from '../sound/SoundLane';
import { SoundExtrasHead, SoundExtrasRows } from '../sound/SoundExtras';
import { SoundRow } from '../sound/SoundRow';
import type { StickerSound } from '../sound/useStickerSound';
import { SmoothnessBadge, SmoothnessLine } from './SmoothnessBar';
import { TrimStrip, type TrimEdge } from './TrimStrip';
import { edgeAtPlayhead, rangeLabel } from './trimMath';

interface TrimToolsProps {
  durationMs: number;
  trimStartMs: number;
  trimEndMs: number;
  playheadMs: number;
  thumbnails: string[];
  onChangeRange: (startMs: number, endMs: number) => void;
  onScrubChange: (ms: number | null) => void;
  speedMultiplier: number;
  onSelectSpeed: (speed: number) => void;
  playback: Playback;
  onSelectPlayback: (playback: Playback) => void;
  /** "Rückwärts": the frames run backwards. */
  reverse: boolean;
  onSelectReverse: (reverse: boolean) => void;
  fine: TrimEdge | null;
  onFineChange: (edge: TrimEdge | null) => void;
  /** Playhead stopped by the user; null while playing. */
  parkedMs: number | null;
  onPark: (ms: number | null) => void;
  /** "Standbild": the frame under the white line becomes the sticker's picture. */
  onMakeStill: (atMs: number) => void;
  stillBusy: boolean;
  sound: StickerSound;
}

const ICON = 15;
const TRACKS = 2 * TrimLayout.trackHeight + TrimLayout.trackGap;
const PLAYBACK_ICONS = { loop: ArrowsClockwise, bounce: ArrowsLeftRight, once: ArrowLineRight };
const NEXT_PLAYBACK: Record<Playback, Playback> = { loop: 'bounce', bounce: 'once', once: 'loop' };

export function TrimTools(p: TrimToolsProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  const [controlsHeight, setControlsHeight] = useState(0);
  const rowHeight = tabletRowHeight(controlsHeight, 2);
  const parked = p.parkedMs;
  const sound = p.sound;
  const soundOn = sound.source !== 'off';
  const linked = sound.placement.linked;
  const [range, length] = rangeLabel(p.trimStartMs, p.trimEndMs).split(' · ');
  const [laneWidth, setLaneWidth] = useState(0);
  /** "⋯" (#347): second page under the tracks with the finer sound settings. */
  const [extras, setExtras] = useState(false);
  const extrasOpen = extras && soundOn && !p.fine;
  const cut = (edge: TrimEdge) => {
    if (parked === null) return;
    const [start, end] = edgeAtPlayhead(edge, parked, p.trimStartMs, p.trimEndMs, p.durationMs);
    haptic('snap');
    p.onChangeRange(start, end);
    p.onPark(null);
  };
  const smoothness = { startMs: p.trimStartMs, endMs: p.trimEndMs, speed: p.speedMultiplier, playback: p.playback };
  const PlaybackGlyph = PLAYBACK_ICONS[p.playback];
  const playbackLabel = PLAYBACK_OPTIONS.find((o) => o.value === p.playback)?.label ?? '';
  const stillAt = parked ?? p.playheadMs;
  const wave = soundOn && linked && laneWidth > 0 ? (
    <SoundWave info={sound.info} shiftMs={sound.placement.shiftMs} videoDurationMs={p.durationMs} width={laneWidth}
      height={TrimLayout.trackHeight} activeFromMs={p.trimStartMs} activeToMs={p.trimEndMs} />
  ) : soundOn ? null : <SoundWave info={null} shiftMs={0} videoDurationMs={1} width={0} height={0} activeFromMs={0} activeToMs={0} />;

  const timeline = (
    <View style={[styles.timeline, cards && styles.wide]}>
      <View style={styles.tracksRow}>
        {!p.fine ? (
          <View style={styles.side}>
            <EditorButton grow={false} style={styles.sideButton}
              accessibilityLabel={parked === null ? 'Pause' : 'Abspielen'}
              onPress={() => p.onPark(parked === null ? Math.max(p.trimStartMs, Math.min(p.playheadMs, p.trimEndMs)) : null)}
              icon={(c) => parked === null ? <Pause size={16} color={c} weight="fill" /> : <Play size={16} color={c} weight="fill" />}
            />
            <EditorButton grow={false} style={styles.sideButton} disabled={!soundOn}
              accessibilityLabel={sound.muted ? 'Ton in der Vorschau an' : 'Ton in der Vorschau aus'}
              onPress={sound.toggleMuted}
              icon={(c) => sound.muted || !soundOn
                ? <SpeakerSlash size={16} color={c} weight="bold" />
                : <SpeakerHigh size={16} color={soundOn ? colors.accent : c} weight="bold" />}
            />
          </View>
        ) : null}
        <View style={styles.tracks} onLayout={(e) => setLaneWidth(e.nativeEvent.layout.width)}>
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
            lane={p.fine ? undefined : { height: TrimLayout.trackHeight, linked: linked || !soundOn, node: wave }}
          />
          {soundOn && !linked && !p.fine ? (
            <SoundLane info={sound.info} placement={sound.placement} videoDurationMs={p.durationMs}
              onSlide={sound.slide} onMoveEdge={sound.moveEdge} />
          ) : null}
          {soundOn && !p.fine ? (
            <ChainButton locked={linked} onToggle={sound.toggleLinked} size={TrimLayout.chain} style={styles.chain}
              accessibilityLabel={linked ? 'Ton vom Video lösen' : 'Ton an das Video koppeln'} />
          ) : null}
        </View>
      </View>
      <SmoothnessLine durationMs={p.durationMs} {...smoothness} />
      {extrasOpen ? <SoundExtrasHead onBack={() => setExtras(false)} /> : <View style={styles.readout}>
        <Text style={[styles.range, { color: colors.textPrimary }]} numberOfLines={1}>
          {range}
          <Text style={{ color: colors.textSecondary }}>{` · ${length}`}</Text>
        </Text>
        <SmoothnessBadge {...smoothness} />
        <Text style={[styles.stillWord, { color: colors.textSecondary }]}>Standbild</Text>
        <EditorButton square grow={false} accessibilityLabel="Dieses Bild als Standbild"
          disabled={p.stillBusy} icon={(c) => <Star size={16} color={c} />}
          onPress={() => p.onMakeStill(stillAt)} />
      </View>}
    </View>
  );

  const controls = (
    <View style={[styles.stack, cards && styles.controls]} onLayout={cards ? (e) => setControlsHeight(e.nativeEvent.layout.height) : undefined}>
      <OneColumn rowHeight={cards ? rowHeight : undefined}>
        {extrasOpen ? <SoundExtrasRows sound={sound} /> : p.fine ? (
          <ToolRow label="30 fps">
            <EditorButton label="Fertig" onPress={() => { p.onScrubChange(null); p.onFineChange(null); }} />
          </ToolRow>
        ) : (
          <View style={styles.halves}>
            <View style={styles.half}>
              <Text numberOfLines={1} style={[styles.halfLabel, { color: colors.textSecondary }]}>Tempo</Text>
              <View style={styles.halfRuler}>
                <ScrubRuler compact {...SPEED_RULER} value={p.speedMultiplier} resetValue={SPEED_RULER.reset}
                  onChange={p.onSelectSpeed} format={formatSpeed} accessibilityLabel="Tempo" />
              </View>
            </View>
            <View style={[styles.half, !soundOn && styles.off]} pointerEvents={soundOn ? 'auto' : 'none'}>
              <Text numberOfLines={1} style={[styles.halfLabel, { color: colors.textSecondary }]}>Lautst.</Text>
              <View style={styles.halfRuler}>
                <ScrubRuler compact {...VOLUME_RULER} value={sound.volume} resetValue={VOLUME_RULER.reset}
                  onChange={sound.setVolume} format={(v) => `${Math.round(v)} %`} accessibilityLabel="Lautstärke" />
              </View>
            </View>
          </View>
        )}
        {extrasOpen ? null : <View style={styles.buttons}>
          <EditorButton square accessibilityLabel={`Ablauf: ${playbackLabel}`} selected={p.playback !== 'once'}
            states={{ count: 3, index: PLAYBACK_OPTIONS.findIndex((o) => o.value === p.playback) }}
            icon={(c) => <PlaybackGlyph size={ICON} color={c} weight="bold" />}
            onPress={() => p.onSelectPlayback(NEXT_PLAYBACK[p.playback])} />
          <EditorButton square role="switch" accessibilityLabel={p.reverse ? 'Rückwärts' : 'Vorwärts'}
            states={{ count: 2, index: p.reverse ? 1 : 0 }}
            icon={(c) => p.reverse ? <ArrowLeft size={ICON} color={c} weight="bold" /> : <ArrowRight size={ICON} color={c} weight="bold" />}
            onPress={() => p.onSelectReverse(!p.reverse)} />
          <View style={[styles.divider, { backgroundColor: colors.line }]} />
          <SoundRow sound={sound} animated onOpenExtras={() => setExtras(true)} />
        </View>}
      </OneColumn>
    </View>
  );
  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Zeitleiste" icon={(c) => <FilmStrip size={ICON} color={c} />}>{timeline}</ToolCard>
        <ToolCard title="Trimmen" icon={(c) => <Gauge size={ICON} color={c} />}>{controls}</ToolCard>
      </ToolCardGrid>
    );
  }
  return <View style={styles.stack}>{timeline}{controls}</View>;
}

const styles = StyleSheet.create({
  wide: { flex: 1, height: undefined },
  controls: { flex: 1, justifyContent: 'space-evenly' },
  stack: { gap: Control.rowGap },
  timeline: { height: TrimLayout.timelineHeight, justifyContent: 'space-between' },
  tracksRow: { flexDirection: 'row', gap: Control.gap },
  side: { gap: TrimLayout.trackGap },
  sideButton: { width: Control.height, height: TrimLayout.trackHeight, paddingHorizontal: 0 },
  tracks: { flex: 1, minWidth: 0, height: TRACKS },
  chain: { position: 'absolute', left: Space.xxs, top: TrimLayout.trackHeight + TrimLayout.trackGap / 2 - TrimLayout.chain / 2 },
  readout: { height: Control.height, flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  range: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  stillWord: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  halves: { flexDirection: 'row', gap: Space.md, height: Control.height },
  half: { flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  halfLabel: { width: TrimLayout.halfLabel, fontFamily: Fonts.medium, fontSize: FontSize.xs },
  halfRuler: { flex: 1, minWidth: 0 },
  off: { opacity: 0.4 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: Control.gap, height: Control.height },
  divider: { width: StyleSheet.hairlineWidth * 2, height: Control.height - Space.md },
});
