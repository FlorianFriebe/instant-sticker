import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowLineLeft, ArrowLineRight, ArrowsClockwise, Gauge, Image as ImageIcon, Pause, Play } from '../../../icons';
import { haptic, PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import type { Playback } from '../../../types';
import { Button, EditorButton, ScrubRuler, SegmentedTabs, ToolRow, ToolRows } from '../../ui';
import { formatSpeed, formatTime } from '../crop/editorFormat';
import { PLAYBACK_OPTIONS, SPEED_RULER } from '../editorOptions';
import { SmoothnessBar } from './SmoothnessBar';
import { TrimStrip, type TrimEdge } from './TrimStrip';
import { edgeAtPlayhead } from './trimMath';

export type TrimTab = 'speed' | 'playback' | 'still';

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
  tab: TrimTab;
  onSelectTab: (tab: TrimTab) => void;
  fine: TrimEdge | null;
  onFineChange: (edge: TrimEdge | null) => void;
  /** Playhead stopped by the user; null while playing. */
  parkedMs: number | null;
  onPark: (ms: number | null) => void;
  /** Only videos can be paused in the editor (GIFs just loop). */
  canPlay: boolean;
  /** "Als Standbild": continue with the frame at this time as a photo. */
  onMakeStill: (atMs: number) => void;
  stillBusy: boolean;
}

const ICON = 15;
/** Frame rate of "Bild für Bild" (trimMath.FRAME_MS). */
const FPS_LABEL = '30 fps';

/**
 * "Trimmen": filmstrip with handles (hold one for frame-by-frame), then
 * sub-tabs Tempo (compact ruler 0.5–2×), Abspielen (loop, bounce, once) and Standbild
 * (one frame as a static sticker).
 */
export const TrimTools: React.FC<TrimToolsProps> = (p) => {
  const { colors } = useTheme();
  const showStrip = p.durationMs > 500;

  const icon = (Glyph: typeof Gauge) =>
    function TabIcon(on: boolean) {
      return <Glyph size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" />;
    };

  return (
    <View style={styles.stack}>
      {showStrip ? (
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
        />
      ) : null}
      {showStrip && !p.fine ? (
        <SmoothnessBar
          durationMs={p.durationMs}
          startMs={p.trimStartMs}
          endMs={p.trimEndMs}
          speed={p.speedMultiplier}
          playback={p.playback}
        />
      ) : null}
      {showStrip && !p.fine ? <PlayheadRow {...p} /> : null}

      {p.fine ? (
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
      ) : (
        <>
          <SegmentedTabs<TrimTab>
            height={36}
            options={[
              { value: 'speed', label: 'Tempo', icon: icon(Gauge) },
              { value: 'playback', label: 'Abspielen', icon: icon(ArrowsClockwise) },
              { value: 'still', label: 'Standbild', icon: icon(ImageIcon) },
            ]}
            value={p.tab}
            onChange={p.onSelectTab}
          />
          {p.tab === 'still' ? (
            <>
              <Button
                label={`Bild bei ${formatTime(p.parkedMs ?? p.playheadMs, 1)} nehmen`}
                icon={<ImageIcon size={18} color={colors.accentOn} weight="bold" />}
                onPress={() => p.onMakeStill(p.parkedMs ?? p.playheadMs)}
                loading={p.stillBusy}
              />
              <Text style={[styles.hint, { color: colors.textSecondary }]}>
                Pausieren oder weiße Linie ziehen, dann wird daraus ein Sticker ohne Bewegung, auch zum Freistellen.
              </Text>
            </>
          ) : p.tab === 'speed' ? (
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
          ) : (
            <>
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
              </ToolRows>
              <Text style={[styles.hint, { color: colors.textSecondary }]}>Wie der Sticker in WhatsApp abläuft</Text>
            </>
          )}
        </>
      )}
    </View>
  );
};

/**
 * Under the strip: play / pause, and while the playhead is stopped the chips
 * that put the start or the end right there.
 */
function PlayheadRow(p: TrimToolsProps) {
  const { colors } = useTheme();
  const parked = p.parkedMs;
  const toggle = () => {
    p.onPark(parked === null ? p.playheadMs : null);
  };
  const setEdge = (edge: TrimEdge) => {
    if (parked === null) return;
    const [s, e] = edgeAtPlayhead(edge, parked, p.trimStartMs, p.trimEndMs, p.durationMs);
    haptic('snap');
    p.onChangeRange(s, e);
    p.onPark(null);
  };
  const chip = (edge: TrimEdge) => (
    <EditorButton
      label={edge === 'start' ? 'Anfang hier' : 'Ende hier'}
      icon={(c) =>
        edge === 'start' ? (
          <ArrowLineLeft size={ICON} color={c} weight="bold" />
        ) : (
          <ArrowLineRight size={ICON} color={c} weight="bold" />
        )
      }
      onPress={() => setEdge(edge)}
    />
  );
  return (
    <View style={styles.playRow}>
      {p.canPlay ? (
        <EditorButton
          square
          onPress={toggle}
          accessibilityLabel={parked === null ? 'Pause' : 'Abspielen'}
          icon={(c) =>
            parked === null ? <Pause size={ICON} color={c} weight="fill" /> : <Play size={ICON} color={c} weight="fill" />
          }
        />
      ) : null}
      {parked !== null ? (
        <>
          {chip('start')}
          <Text style={[styles.time, { color: colors.textSecondary }]}>{formatTime(parked, 1)}</Text>
          {chip('end')}
        </>
      ) : (
        <Text style={[styles.hint, styles.grow, { color: colors.textSecondary }]}>
          Weiße Linie ziehen, um eine Stelle zu suchen
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  playRow: { flexDirection: 'row', alignItems: 'center', gap: Control.gap, marginTop: -Space.sm },
  time: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  grow: { flex: 1, textAlign: 'left' },
  stack: { gap: Control.rowGap + Control.gap },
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
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
