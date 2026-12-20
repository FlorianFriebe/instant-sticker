/**
 * Video trimming with a full-width speed ruler and one track for silent clips, or separate video
 * and sound controls when audio is available.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Text } from '../../ui/Text';
import { ArrowLeft, ArrowRight, ArrowsClockwise, ArrowsLeftRight, ArrowLineRight, FilmStrip, Gauge, Pause, Play, SpeakerHigh, SpeakerSlash, Star } from '../../../icons';
import { haptic, IconSwap, quickGlide } from '../../../motion';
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
  const showSoundTrack = sound.hasOwnSound || sound.checkingOwnSound || soundOn;
  const soundTrackProgress = useSharedValue(showSoundTrack ? 1 : 0);
  useEffect(() => {
    soundTrackProgress.set(quickGlide(showSoundTrack ? 1 : 0));
  }, [showSoundTrack, soundTrackProgress]);
  const soundTrackStyle = useAnimatedStyle(() => ({ opacity: soundTrackProgress.get() }));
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
  const wave = showSoundTrack && (!soundOn || (linked && laneWidth > 0)) ? (
    <SoundWave info={sound.info} shiftMs={sound.placement.shiftMs} videoDurationMs={p.durationMs} width={laneWidth}
      height={TrimLayout.trackHeight} activeFromMs={p.trimStartMs} activeToMs={p.trimEndMs} />
  ) : null;

  const timeline = (
    <View style={[styles.timeline, cards && styles.wide]}>
      <View style={styles.tracksRow}>
        {!p.fine ? (
          <View style={styles.side}>
            <EditorButton grow={false} style={styles.sideButton}
              accessibilityLabel={parked === null ? 'Pause' : 'Abspielen'}
              onPress={() => p.onPark(parked === null ? Math.max(p.trimStartMs, Math.min(p.playheadMs, p.trimEndMs)) : null)}
              icon={(c) => (
                <IconSwap iconKey={parked === null ? 'pause' : 'play'} effect="spin">
                  {parked === null ? <Pause size={16} color={c} weight="fill" /> : <Play size={16} color={c} weight="fill" />}
                </IconSwap>
              )}
            />
            {showSoundTrack ? (
              <EditorButton grow={false} style={styles.sideButton} disabled={!soundOn}
                accessibilityLabel={sound.muted ? 'Ton in der Vorschau an' : 'Ton in der Vorschau aus'}
                onPress={sound.toggleMuted}
                icon={(c) => {
                  const muted = sound.muted || !soundOn;
                  return (
                    <IconSwap iconKey={muted ? 'muted' : 'unmuted'} effect="spin">
                      {muted
                        ? <SpeakerSlash size={16} color={c} weight="bold" />
                        : <SpeakerHigh size={16} color={colors.accent} weight="bold" />}
                    </IconSwap>
                  );
                }}
              />
            ) : null}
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
            lane={!p.fine && showSoundTrack ? { linked: linked || !soundOn, node: wave } : undefined}
            soundTrackProgress={soundTrackProgress}
          />
          {soundOn && !linked && !p.fine ? (
            <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, soundTrackStyle]}>
              <SoundLane info={sound.info} placement={sound.placement} videoDurationMs={p.durationMs}
                onSlide={sound.slide} onMoveEdge={sound.moveEdge} />
            </Animated.View>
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

  const speed = <ScrubRuler compact {...SPEED_RULER} value={p.speedMultiplier} resetValue={SPEED_RULER.reset}
    onChange={p.onSelectSpeed} format={formatSpeed} accessibilityLabel="Tempo" />;
  const controls = (
    <View style={[styles.stack, cards && styles.controls]} onLayout={cards ? (e) => setControlsHeight(e.nativeEvent.layout.height) : undefined}>
      <OneColumn rowHeight={cards ? rowHeight : undefined}>
        {extrasOpen ? <SoundExtrasRows sound={sound} /> : p.fine ? (
          <ToolRow label="30 fps">
            <EditorButton label="Fertig" onPress={() => { p.onScrubChange(null); p.onFineChange(null); }} />
          </ToolRow>
        ) : !showSoundTrack ? (
          <ToolRow label="Tempo">{speed}</ToolRow>
        ) : (
          <View style={styles.halves}>
            <View style={styles.half}>
              <Text numberOfLines={1} style={[styles.halfLabel, { color: colors.textSecondary }]}>Tempo</Text>
              <View style={styles.halfRuler}>
                {speed}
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
            icon={(c) => <IconSwap iconKey={p.playback} effect="spin"><PlaybackGlyph size={ICON} color={c} weight="bold" /></IconSwap>}
            onPress={() => p.onSelectPlayback(NEXT_PLAYBACK[p.playback])} />
          <EditorButton square role="switch" accessibilityLabel={p.reverse ? 'Rückwärts' : 'Vorwärts'}
            states={{ count: 2, index: p.reverse ? 1 : 0 }}
            icon={(c) => (
              <IconSwap iconKey={p.reverse ? 'reverse' : 'forward'} effect="flip">
                {p.reverse ? <ArrowLeft size={ICON} color={c} weight="bold" /> : <ArrowRight size={ICON} color={c} weight="bold" />}
              </IconSwap>
            )}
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
