/**
 * "Ton" for a still image (#346): one sound track, hold the mic to record (up to 60 s), then pick
 * the 10 s that play with handles or by dragging the middle; Lautstärke; delete and record again
 * in one move each.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pause, Play, SpeakerHigh } from '../../../icons';
import { IconSwap } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Space, TrimLayout } from '../../../theme';
import { EditorButton, ScrubRuler, ToolCard, ToolRow } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { Text } from '../../ui/Text';
import { rangeLabel } from '../trim/trimMath';
import { VOLUME_RULER } from '../editorOptions';
import { SoundExtrasHead, SoundExtrasRows } from './SoundExtras';
import { SoundLane } from './SoundLane';
import { SoundRow } from './SoundRow';
import type { StickerSound } from './useStickerSound';

interface StillSoundToolsProps {
  sound: StickerSound;
  /** The still came from a video: "Original" offers its sound. */
  fromVideo: boolean;
}

const ICON = 15;
/** Tall track: the timeline block minus the readout row. */
const LANE = TrimLayout.timelineHeight - Control.height - Space.xs;

export function StillSoundTools({ sound, fromVideo }: StillSoundToolsProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  const on = sound.source !== 'off' && sound.info?.hasSound === true;
  /** "⋯" (#347): the finer settings on a second page. */
  const [extras, setExtras] = useState(false);
  const extrasOpen = extras && on;
  const p = sound.placement;
  const [range, length] = rangeLabel(p.fromMs, p.toMs).split(' · ');
  const body = (
    <View style={styles.stack}>
      <View style={styles.timeline}>
        <SoundLane standalone height={LANE} info={on ? sound.info : null} placement={on ? p : { ...p, fromMs: 0, toMs: 0 }}
          videoDurationMs={Math.max(1, sound.info?.durationMs ?? 1)} slideFrom={p.fromMs}
          onSlide={sound.moveWindow} onMoveEdge={sound.moveEdge} />
        {extrasOpen ? <SoundExtrasHead onBack={() => setExtras(false)} /> : <View style={styles.readout}>
          <Text style={[styles.range, { color: colors.textPrimary }]} numberOfLines={1}>
            {on ? range : 'Halten zum Aufnehmen'}
            {on ? <Text style={{ color: colors.textSecondary }}>{` · ${length}`}</Text> : null}
          </Text>
          <EditorButton square grow={false} disabled={!on}
            accessibilityLabel={sound.muted ? 'Ton abspielen' : 'Ton anhalten'}
            icon={(c) => (
              <IconSwap iconKey={sound.muted ? 'play' : 'pause'} effect="spin">
                {sound.muted ? <Play size={16} color={c} weight="fill" /> : <Pause size={16} color={c} weight="fill" />}
              </IconSwap>
            )}
            onPress={sound.toggleMuted} />
        </View>}
      </View>
      {extrasOpen ? <SoundExtrasRows sound={sound} /> : <>
      <ToolRow label="Lautst.">
        <View style={[styles.flex, !on && styles.off]} pointerEvents={on ? 'auto' : 'none'}>
          <ScrubRuler compact {...VOLUME_RULER} value={sound.volume} resetValue={VOLUME_RULER.reset}
            onChange={sound.setVolume} format={(v) => `${Math.round(v)} %`} accessibilityLabel="Lautstärke" />
        </View>
      </ToolRow>
      <View style={styles.buttons}>
        <SoundRow sound={sound} animated={fromVideo} onOpenExtras={() => setExtras(true)} />
      </View>
      </>}
    </View>
  );
  if (cards) return <ToolCard title="Ton" icon={(c) => <SpeakerHigh size={ICON} color={c} />}>{body}</ToolCard>;
  return body;
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  timeline: { height: TrimLayout.timelineHeight, justifyContent: 'space-between' },
  readout: { height: Control.height, flexDirection: 'row', alignItems: 'center', gap: Space.xs },
  range: { flex: 1, fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  flex: { flex: 1 },
  off: { opacity: 0.4 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: Control.gap, height: Control.height },
});
