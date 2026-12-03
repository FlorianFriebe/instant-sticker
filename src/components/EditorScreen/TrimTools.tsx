import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowsClockwise, Gauge } from 'phosphor-react-native';
import { haptic, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { Playback } from '../../types';
import { ScrubRuler, SegmentedTabs } from '../ui';
import { formatSpeed } from './editorFormat';
import { PLAYBACK_OPTIONS, SPEED_RULER } from './editorOptions';
import { TrimStrip, type TrimEdge } from './TrimStrip';

export type TrimTab = 'speed' | 'playback';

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
}

const ICON = 15;
/** Frame rate of "Bild für Bild" (trimMath.FRAME_MS). */
const FPS_LABEL = '30 fps';

/**
 * "Trimmen": filmstrip with handles (hold one for frame-by-frame), then
 * sub-tabs Tempo (ruler 0.5–2×) and Abspielen (loop, bounce, once).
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
        />
      ) : null}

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
            ]}
            value={p.tab}
            onChange={p.onSelectTab}
          />
          {p.tab === 'speed' ? (
            <ScrubRuler
              value={p.speedMultiplier}
              min={SPEED_RULER.min}
              max={SPEED_RULER.max}
              step={SPEED_RULER.step}
              stops={SPEED_RULER.stops}
              resetValue={SPEED_RULER.reset}
              onChange={p.onSelectSpeed}
              format={formatSpeed}
              caption="Tempo"
              accessibilityLabel="Tempo"
            />
          ) : (
            <>
              <SegmentedTabs<Playback>
                height={36}
                options={PLAYBACK_OPTIONS}
                value={p.playback}
                onChange={p.onSelectPlayback}
              />
              <Text style={[styles.hint, { color: colors.textSecondary }]}>Wie der Sticker in WhatsApp abläuft</Text>
            </>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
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
