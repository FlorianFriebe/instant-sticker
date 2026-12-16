/** Filmstrip, range readout and the active trim controls on the editor grid. */
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowLeft, ArrowLineRight, ArrowRight, ArrowsClockwise, ArrowsLeftRight, FilmStrip, Gauge, Pause, Play } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Space, ToolGrid, TrimLayout } from '../../../theme';
import type { Playback } from '../../../types';
import { EditorButton, ScrubRuler, SegmentedTabs, ToolRow } from '../../ui';
import { formatSpeed } from '../crop/editorFormat';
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

  return (
    <View style={styles.stack}>
      <View style={styles.timeline}>
        {!p.fine ? (
          <EditorButton grow={false} style={styles.pause}
            accessibilityLabel={parked === null ? 'Pause' : 'Abspielen'}
            onPress={() => p.onPark(parked === null ? Math.max(p.trimStartMs, Math.min(p.playheadMs, p.trimEndMs)) : null)}
            icon={(c) => parked === null ? <Pause size={16} color={c} weight="fill" /> : <Play size={16} color={c} weight="fill" />}
          />
        ) : null}
        <View style={styles.filmstrip}>
          <TrimStrip
            height={STRIP_HEIGHT}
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
      <SegmentedTabs<TrimTab>
        height={ToolGrid.headHeight}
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
        <View style={styles.playback}>
          <View style={styles.choices} accessibilityLabel="Ablauf">
            {PLAYBACK_OPTIONS.map(({ value, label }) => {
              const Glyph = PLAYBACK_ICONS[value];
              return <EditorButton key={value} square accessibilityLabel={label} selected={p.playback === value}
                icon={(c) => <Glyph size={ICON} color={c} weight="bold" />} onPress={() => p.onSelectPlayback(value)} />;
            })}
          </View>
          <View style={styles.choices} accessibilityLabel="Richtung">
            <EditorButton square accessibilityLabel="Vorwärts" selected={!p.reverse}
              icon={(c) => <ArrowRight size={ICON} color={c} weight="bold" />} onPress={() => p.onSelectReverse(false)} />
            <EditorButton square accessibilityLabel="Rückwärts" selected={p.reverse}
              icon={(c) => <ArrowLeft size={ICON} color={c} weight="bold" />} onPress={() => p.onSelectReverse(true)} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  timeline: { height: ToolGrid.threeRows, flexDirection: 'row', alignItems: 'flex-start', gap: Control.gap },
  filmstrip: { flex: 1, minWidth: 0, gap: Space.xs },
  pause: { width: Control.height, height: STRIP_HEIGHT, paddingHorizontal: 0 },
  readout: { height: TrimLayout.readoutHeight, flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  range: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  playback: { flexDirection: 'row', gap: Space.md },
  choices: { flexDirection: 'row', gap: Control.gap },
});
