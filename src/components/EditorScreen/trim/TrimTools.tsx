/** Filmstrip, range readout and the active trim controls on the editor grid. */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowLeft, ArrowLineRight, ArrowRight, ArrowsClockwise, ArrowsLeftRight, FilmStrip, Gauge, Pause, Play } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Space, ToolGrid, TrimLayout, WideControl } from '../../../theme';
import type { Playback } from '../../../types';
import { EditorButton, ScrubRuler, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow } from '../../ui';
import { OneColumn, useToolCards } from '../../ui/controlSize';
import { formatSpeed } from '../crop/editorFormat';
import { PLAYBACK_GRID_SPANS, tabletRowHeight } from '../toolBudget';
import { PLAYBACK_OPTIONS, SPEED_RULER } from '../editorOptions';
import { FrameActions, type FrameSelection } from './FramesPanel';
import { SmoothnessBadge, SmoothnessLine } from './SmoothnessBar';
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
  frameSelection: FrameSelection;
}

const ICON = 15;
const STRIP_HEIGHT = ToolGrid.threeRows - TrimLayout.readoutHeight - TrimLayout.lengthLine - 2 * Space.xs;
const PLAYBACK_ICONS = { loop: ArrowsClockwise, bounce: ArrowsLeftRight, once: ArrowLineRight };

export function TrimTools(p: TrimToolsProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  const [timelineHeight, setTimelineHeight] = useState(0);
  const [controlsHeight, setControlsHeight] = useState(0);
  const rowHeight = tabletRowHeight(controlsHeight, 2);
  const stripHeight = cards && timelineHeight > 0 ? Math.max(STRIP_HEIGHT, timelineHeight - TrimLayout.readoutHeight - TrimLayout.lengthLine - 2 * Space.xs) : STRIP_HEIGHT;
  const parked = p.parkedMs;
  const frames = p.tab === 'frames' ? p.frameSelection : undefined;
  const [range, length] = rangeLabel(p.trimStartMs, p.trimEndMs).split(' · ');
  const cut = (edge: TrimEdge) => {
    if (parked === null) return;
    const [start, end] = edgeAtPlayhead(edge, parked, p.trimStartMs, p.trimEndMs, p.durationMs);
    haptic('snap');
    p.onChangeRange(start, end);
    p.onPark(null);
  };
  const tabIcon = (Glyph: typeof Gauge) => function TrimTabIcon(on: boolean) {
    return <Glyph size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" />;
  };
  const smoothness = { startMs: p.trimStartMs, endMs: p.trimEndMs, speed: p.speedMultiplier, playback: p.playback };

  const timeline = (
      <View style={[styles.timeline, cards && styles.wide]} onLayout={cards ? (e) => setTimelineHeight(e.nativeEvent.layout.height) : undefined}>
        {!p.fine ? (
          <EditorButton grow={false} style={[styles.pause, cards && { height: stripHeight }]}
            accessibilityLabel={parked === null ? 'Pause' : 'Abspielen'}
            onPress={() => p.onPark(parked === null ? Math.max(p.trimStartMs, Math.min(p.playheadMs, p.trimEndMs)) : null)}
            icon={(c) => parked === null ? <Pause size={16} color={c} weight="fill" /> : <Play size={16} color={c} weight="fill" />}
          />
        ) : null}
        <View style={styles.filmstrip}>
          <TrimStrip
            height={stripHeight}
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
            frameSelection={frames}
          />
          <SmoothnessLine durationMs={p.durationMs} {...smoothness} />
          <View style={styles.readout}>
            <Text style={[styles.range, { color: colors.textPrimary }]} numberOfLines={1} accessibilityLiveRegion={frames ? 'polite' : 'none'}>
              {range}
              {frames ? (
                frames.status ? <Text style={{ color: colors.selection }}>{` · ${frames.status}`}</Text> : null
              ) : (
                <Text style={{ color: colors.textSecondary }}>{` · ${length}`}</Text>
              )}
            </Text>
            <SmoothnessBadge {...smoothness} />
          </View>
        </View>
      </View>
  );
  const controls = (
    <View style={[styles.stack, cards && styles.controls]} onLayout={cards ? (e) => setControlsHeight(e.nativeEvent.layout.height) : undefined}>
      <OneColumn rowHeight={cards ? rowHeight : undefined}>
      <SegmentedTabs<TrimTab>
        shape="control"
        height={cards ? WideControl.height : ToolGrid.headHeight}
        options={[
          { value: 'speed', label: 'Tempo', icon: tabIcon(Gauge) },
          { value: 'frames', label: 'Frames', icon: tabIcon(FilmStrip) },
          { value: 'playback', label: 'Abspielen', icon: tabIcon(ArrowsClockwise) },
        ]}
        value={p.tab}
        onChange={(tab) => {
          p.onFineChange(null);
          p.onScrubChange(null);
          p.onSelectTab(tab);
        }}
      />
      {p.fine ? (
        <ToolRow label="30 fps">
          <EditorButton label="Fertig" onPress={() => { p.onScrubChange(null); p.onFineChange(null); }} />
        </ToolRow>
      ) : p.tab === 'speed' ? (
        <ToolRow label="Tempo">
          <ScrubRuler compact {...SPEED_RULER} value={p.speedMultiplier} resetValue={SPEED_RULER.reset}
            onChange={p.onSelectSpeed} format={formatSpeed} accessibilityLabel="Tempo" />
        </ToolRow>
      ) : frames ? (
        <FrameActions selection={frames} />
      ) : (
        <ToolRow label="Ablauf">
          {PLAYBACK_OPTIONS.map(({ value, label }) => {
            const Glyph = PLAYBACK_ICONS[value];
            return <EditorButton key={value} accessibilityLabel={label} selected={p.playback === value}
              icon={(c) => <Glyph size={ICON} color={c} weight="bold" />} onPress={() => p.onSelectPlayback(value)} />;
          })}
          <EditorButton style={styles.direction} label={p.reverse ? 'Rückwärts' : 'Vorwärts'} role="switch"
            accessibilityLabel={p.reverse ? 'Rückwärts' : 'Vorwärts'} states={{ count: 2, index: p.reverse ? 1 : 0 }}
            icon={(c) => p.reverse ? <ArrowLeft size={ICON} color={c} weight="bold" /> : <ArrowRight size={ICON} color={c} weight="bold" />}
            onPress={() => p.onSelectReverse(!p.reverse)} />
        </ToolRow>
      )}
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
  timeline: { height: ToolGrid.threeRows, flexDirection: 'row', alignItems: 'flex-start', gap: Control.gap },
  filmstrip: { flex: 1, minWidth: 0, gap: Space.xs },
  pause: { width: Control.height, height: STRIP_HEIGHT, paddingHorizontal: 0 },
  readout: { height: TrimLayout.readoutHeight, flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  range: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  direction: { flex: PLAYBACK_GRID_SPANS[3] / PLAYBACK_GRID_SPANS[0] },
});
