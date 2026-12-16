import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowsClockwise, FilmStrip, Gauge, Pause, Play } from '../../../icons';
import { haptic, PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import type { Playback } from '../../../types';
import { EditorButton, ScrubRuler, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow, ToolRows } from '../../ui';
import { useControlColumns, useStackedTabs, useToolCards } from '../../ui/controlSize';
import { SectionTitle } from '../../ui/SectionTitle';
import { formatSpeed } from '../crop/editorFormat';
import { PLAYBACK_OPTIONS, SPEED_RULER } from '../editorOptions';
import { SmoothnessBadge } from './SmoothnessBar';
import { TrimStrip, type TrimEdge } from './TrimStrip';
import { edgeAtPlayhead, rangeLabel } from './trimMath';

export type TrimTab = 'speed' | 'frames' | 'playback';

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
  tab: TrimTab;
  onSelectTab: (tab: TrimTab) => void;
  fine: TrimEdge | null;
  onFineChange: (edge: TrimEdge | null) => void;
  /** Playhead stopped by the user; null while playing. */
  parkedMs: number | null;
  onPark: (ms: number | null) => void;
  /** "Frames": the frame strip (FramesPanel), built by the caller. */
  framesPanel: React.ReactNode;
  /** "Frames": the chosen frame ("Frame 2 von 24"), shown in the time line instead of the length. */
  frameStatus?: string | null;
}

const ICON = 15;

/** Card value of "Abspielen", e.g. "Schleife · rückwärts". */
const playbackLabel = (playback: Playback, reverse: boolean) => {
  const label = PLAYBACK_OPTIONS.find((o) => o.value === playback)?.label ?? '';
  return reverse ? `${label} · rückwärts` : label;
};
/** Frame rate of "Bild für Bild" (trimMath.FRAME_MS). */
const FPS_LABEL = '30 fps';

/**
 * "Trimmen" (like Samsung Studio): filmstrip with handles (hold one for frame by frame),
 * a white playhead (hold it for frame by frame), and tabs for speed, frames and playback.
 */
export const TrimTools: React.FC<TrimToolsProps> = (p) => {
  const { colors } = useTheme();
  const stacked = useStackedTabs();
  const cards = useToolCards();
  const across = useControlColumns() === 1;
  const showStrip = p.durationMs > 500;
  const cut = (edge: TrimEdge) => {
    const at = p.parkedMs;
    if (at === null) return;
    const [s, e] = edgeAtPlayhead(edge, at, p.trimStartMs, p.trimEndMs, p.durationMs);
    haptic('snap');
    p.onChangeRange(s, e);
    p.onPark(null);
  };

  const icon = (Glyph: typeof Gauge) =>
    function TabIcon(on: boolean) {
      return <Glyph size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" />;
    };

  const parked = p.parkedMs;
  const [range, length] = rangeLabel(p.trimStartMs, p.trimEndMs).split(' · ');
  // Only phones show one sub-tab at a time; there the chosen frame replaces the length.
  const frameText = !stacked && !cards && p.tab === 'frames' ? p.frameStatus : null;
  const timeline = showStrip ? (
    <View style={styles.timeline}>
      <View style={styles.timelineRow}>
        {!p.fine ? (
          <EditorButton square grow={false} style={styles.pause}
            accessibilityLabel={parked === null ? 'Pause' : 'Abspielen'}
            onPress={() => p.onPark(parked === null ? Math.max(p.trimStartMs, Math.min(p.playheadMs, p.trimEndMs)) : null)}
            icon={(color) => parked === null ? <Pause size={16} color={color} weight="fill" /> : <Play size={16} color={color} weight="fill" />} />
        ) : null}
        <View style={styles.filmstrip}>
          <TrimStrip
          durationMs={p.durationMs}
          startMs={p.trimStartMs}
          endMs={p.trimEndMs}
          playheadMs={p.playheadMs}
          thumbnails={p.thumbnails}
          onChangeRange={p.onChangeRange}
          onScrubChange={p.onScrubChange}
          fine={p.fine}
          onFineChange={p.onFineChange}
          parkedMs={p.parkedMs}
          onPark={p.onPark}
          onCut={cut}
          />
        </View>
      </View>
      {!p.fine ? (
        <View style={[styles.timelineRow, styles.timeLine]}>
          <Text style={[styles.range, { color: colors.textPrimary }]} numberOfLines={1} accessibilityLiveRegion={frameText ? 'polite' : 'none'}>
            {range}
            {frameText ? (
              <Text style={{ color: colors.accent }}>{` · ${frameText}`}</Text>
            ) : (
              <Text style={{ color: colors.textSecondary }}>{` · ${length}`}</Text>
            )}
          </Text>
          <SmoothnessBadge startMs={p.trimStartMs} endMs={p.trimEndMs} speed={p.speedMultiplier} playback={p.playback} />
        </View>
      ) : null}
    </View>
  ) : null;
  const parts: Record<TrimTab, React.ReactNode> = {
    frames: p.framesPanel,
    speed: (
            <ToolRows>
              <ToolRow label="Tempo">
                <ScrubRuler
                  compact
                  value={p.speedMultiplier}
                  min={SPEED_RULER.min}
                  max={SPEED_RULER.max}
                  step={SPEED_RULER.step}
                  stops={SPEED_RULER.stops}
                  resetValue={SPEED_RULER.reset}
                  onChange={p.onSelectSpeed}
                  format={formatSpeed}
                  accessibilityLabel="Tempo"
                />
              </ToolRow>
            </ToolRows>
    ),
    playback: (
            <ToolRows>
              <ToolRow label="Ablauf">
                {PLAYBACK_OPTIONS.map((o) => (
                  <EditorButton
                    key={o.value}
                    label={o.label}
                    selected={p.playback === o.value}
                    onPress={() => p.onSelectPlayback(o.value)}
                  />
                ))}
              </ToolRow>
              <ToolRow label="Richtung">
                <EditorButton label="Vorwärts" selected={!p.reverse} onPress={() => p.onSelectReverse(false)} />
                <EditorButton label="Rückwärts" selected={p.reverse} onPress={() => p.onSelectReverse(true)} />
              </ToolRow>
            </ToolRows>
    ),
  };
  const settings = p.fine ? (
        <View style={[styles.banner, { backgroundColor: colors.accentSurface }]}>
          <Text style={[styles.bannerText, { color: colors.textPrimary }]}>
            Finger halten und schieben · ‹ › ein Bild
          </Text>
          <Text style={[styles.fps, { color: colors.accent }]}>{FPS_LABEL}</Text>
          <PressableScale
            onPress={() => {
              haptic('success');
              p.onScrubChange(null);
              p.onFineChange(null);
            }}
            accessibilityRole="button"
            style={[styles.done, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.doneText, { color: colors.accentOn }]}>Fertig</Text>
          </PressableScale>
        </View>
  ) : stacked ? (
    <>
      <SectionTitle>Tempo</SectionTitle>
      {parts.speed}
      <SectionTitle>Frames</SectionTitle>
      {parts.frames}
      <SectionTitle>Abspielen</SectionTitle>
      {parts.playback}
    </>
  ) : (
    <>
          <SegmentedTabs<TrimTab>
            height={TrimLayout.tabsHeight}
            options={[
              { value: 'speed', label: 'Tempo', icon: icon(Gauge) },
              { value: 'frames', label: 'Frames', icon: icon(FilmStrip) },
              { value: 'playback', label: 'Abspielen', icon: icon(ArrowsClockwise) },
            ]}
            value={p.tab}
            onChange={p.onSelectTab}
          />
      {parts[p.tab]}
    </>
  );

  // Tablet upright: timeline on top, Tempo and Abspielen as cards side by side, Frames below.
  // Across (side panel): the cards below each other, the timeline at the bottom of the column.
  if (cards) {
    return (
      <View style={[styles.stack, !across && styles.fill]}>
        {across ? null : timeline}
        {p.fine ? (
          settings
        ) : (
          <>
            <ToolCardGrid>
              <ToolCard title="Tempo" value={formatSpeed(p.speedMultiplier)} icon={(c) => <Gauge size={ICON} color={c} weight="bold" />}>
                {parts.speed}
              </ToolCard>
              <ToolCard
                title="Abspielen"
                value={playbackLabel(p.playback, p.reverse)}
                icon={(c) => <ArrowsClockwise size={ICON} color={c} weight="bold" />}
              >
                {parts.playback}
              </ToolCard>
            </ToolCardGrid>
            <ToolCard title="Frames" icon={(c) => <FilmStrip size={ICON} color={c} weight="bold" />}>
              {parts.frames}
            </ToolCard>
          </>
        )}
        {across ? timeline : null}
      </View>
    );
  }

  // Tablet side panel: settings first, the timeline at the bottom of the panel.
  return (
    <View style={styles.stack}>
      {stacked ? settings : timeline}
      {stacked ? timeline : settings}
    </View>
  );
};

const styles = StyleSheet.create({
  timeline: { gap: Space.xxs },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: TrimLayout.timelineGap },
  filmstrip: { flex: 1, minWidth: 0 },
  pause: { width: TrimLayout.actionSize, height: TrimLayout.actionSize },
  timeLine: { paddingLeft: TrimLayout.actionSize + TrimLayout.timelineGap },
  range: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  stack: { gap: Control.rowGap },
  fill: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingLeft: Space.md,
    paddingRight: Space.xs,
    paddingVertical: Space.xs,
    borderRadius: Radii.lg,
  },
  bannerText: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  fps: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  done: { height: 36, paddingHorizontal: Space.lg, borderRadius: Radii.pill, justifyContent: 'center' },
  doneText: { fontFamily: Fonts.bold, fontSize: FontSize.body },
});
