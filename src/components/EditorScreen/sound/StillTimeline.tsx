/**
 * "Ton → Zeitleiste" of a still image: like the timeline of "Trimmen", with the sound track as high as
 * both tracks there. Handles pick the part that plays (at most 10 s), "Kurven" its volume along the way.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { noticeMs } from '../../../app/noticeTime';
import { ArrowCounterClockwise, Microphone, Pause, Play, Plus, SpeakerHigh, SpeakerSlash, Trash } from '../../../icons';
import { IconSwap, PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { SOUND_NUDGE_MS } from '../editorOptions';
import { CurveIcon } from '../ToolIcons';
import { CurveRow } from '../trim/CurveRow';
import { CurveView } from '../trim/CurveView';
import { useBackGestureGuard } from '../trim/useBackGestureGuard';
import { useCurves } from '../trim/useCurves';
import { SoundLane } from './SoundLane';
import type { StickerSound } from './useStickerSound';

const HEIGHT = 2 * TrimLayout.trackHeight + TrimLayout.trackGap;
const ICON = 15;
const SIDE_ICON = 16;
const CURVE_ICON = 18;

interface StillTimelineProps {
  sound: StickerSound;
  /** "Eigener Ton": over to the tab with file and microphone. */
  onOwnSound: () => void;
}

/** The whole sound with the handles of the part that plays; a longer sound slides under the finger. */
function StillLane({ sound, durationMs }: { sound: StickerSound; durationMs: number }) {
  const { ref, onLayout } = useBackGestureGuard();
  return (
    <View ref={ref} onLayout={onLayout}>
      <SoundLane standalone height={HEIGHT} info={sound.info} placement={sound.placement} videoDurationMs={durationMs}
        slideFrom={sound.placement.fromMs} silent={sound.silenced} onSlide={sound.moveWindow} onMoveEdge={sound.moveEdge} />
    </View>
  );
}

export function StillTimeline({ sound, onOwnSound }: StillTimelineProps) {
  const { colors } = useTheme();
  const curves = useCurves({ sound });
  const [curvesWanted, setCurvesOpen] = useState(false);
  const on = sound.source !== 'off';
  const curvesOpen = curvesWanted && on;
  const p = sound.placement;
  const durationMs = Math.max(1, sound.info?.durationMs ?? 1);
  const slides = on && p.toMs - p.fromMs < durationMs;

  const inviting = curvesOpen && !curves.marked;
  const [noticeGone, setNoticeGone] = useState(false);
  useEffect(() => {
    if (!inviting) return;
    const t = setTimeout(() => setNoticeGone(true), noticeMs('long'));
    return () => { clearTimeout(t); setNoticeGone(false); };
  }, [inviting]);

  let track;
  if (!on) {
    track = (
      <PressableScale accessibilityRole="button" accessibilityLabel="Eigenen Ton hinzufügen" onPress={onOwnSound}
        style={[styles.add, { borderColor: colors.textSecondary }]}>
        <Plus size={ICON - 2} color={colors.textSecondary} weight="bold" />
        <Text numberOfLines={1} style={[styles.addText, { color: colors.textSecondary }]}>Eigenen Ton hinzufügen</Text>
      </PressableScale>
    );
  } else if (curvesOpen) {
    track = <CurveView curves={curves} sound={sound} startMs={p.fromMs} endMs={p.toMs} />;
  } else {
    track = <StillLane sound={sound} durationMs={durationMs} />;
  }

  return (
    <View style={styles.stack}>
      <View style={styles.block}>
        <View style={styles.side}>
          <EditorButton grow={false} style={styles.sideButton} disabled={!on}
            accessibilityLabel={sound.muted ? 'Abspielen' : 'Pause'} onPress={sound.toggleMuted}
            icon={(c) => (
              <IconSwap iconKey={sound.muted || !on ? 'play' : 'pause'} effect="spin">
                {sound.muted || !on ? <Play size={SIDE_ICON} color={c} weight="fill" /> : <Pause size={SIDE_ICON} color={c} weight="fill" />}
              </IconSwap>
            )} />
          <EditorButton grow={false} role="switch" style={styles.sideButton} disabled={!on}
            accessibilityLabel={sound.silenced ? 'Ton im Sticker an' : 'Ton im Sticker aus'} onPress={sound.toggleSilenced}
            icon={(c) => (
              <IconSwap iconKey={sound.silenced || !on ? 'muted' : 'unmuted'} effect="spin">
                {sound.silenced || !on
                  ? <SpeakerSlash size={SIDE_ICON} color={c} weight="bold" />
                  : <SpeakerHigh size={SIDE_ICON} color={colors.accent} weight="bold" />}
              </IconSwap>
            )} />
        </View>
        <View style={styles.track}>
          {track}
          {inviting && !noticeGone ? (
            <View pointerEvents="none" style={styles.noticeWrap}>
              <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: colors.inverse }]}>
                <Text style={[styles.noticeText, { color: colors.inverseText }]}>Tippen setzt einen Punkt</Text>
              </View>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.row}>
        <View style={[styles.cell, styles.length]}>
          <Text numberOfLines={1} style={[styles.seconds, { color: on ? colors.textPrimary : colors.textSecondary }]}>
            {on ? `${((p.toMs - p.fromMs) / 1000).toFixed(1).replace('.', ',')} s` : 'Kein Ton'}
          </Text>
        </View>
        {curvesOpen ? (
          <EditorButton style={styles.two} label="Zurücksetzen" accessibilityLabel="Lautstärke zurücksetzen" disabled={!curves.changed}
            icon={(c) => <ArrowCounterClockwise size={ICON} color={c} weight="bold" />} onPress={curves.reset} />
        ) : (
          <>
            <EditorButton style={styles.cell} label="−0,1 s" accessibilityLabel="Ausschnitt 0,1 Sekunden früher" disabled={!slides}
              onPress={() => sound.nudge(SOUND_NUDGE_MS)} />
            <EditorButton style={styles.cell} label="+0,1 s" accessibilityLabel="Ausschnitt 0,1 Sekunden später" disabled={!slides}
              onPress={() => sound.nudge(-SOUND_NUDGE_MS)} />
          </>
        )}
        <EditorButton style={styles.cell} label="Kurven" selected={curvesOpen} marked={curves.marked && !curvesOpen} disabled={!on}
          icon={(c) => <CurveIcon size={CURVE_ICON} color={c} />} onPress={() => setCurvesOpen(!curvesOpen)} />
      </View>
      {curvesOpen ? <CurveRow curves={curves} /> : (
        <View style={styles.row}>
          <EditorButton style={styles.cell} accessibilityLabel="Ton löschen" disabled={!on}
            icon={(c) => <Trash size={ICON} color={on ? colors.danger : c} weight="bold" />} onPress={sound.removeOwn} />
          <EditorButton style={styles.three} label="Eigener Ton"
            icon={() => <Microphone size={ICON} color={colors.accent} weight="bold" />} onPress={onOwnSound} />
        </View>
      )}
    </View>
  );
}

/** Four equal columns like "Trimmen"; wider buttons take the paddings and gaps between them too. */
const cell: ViewStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, paddingHorizontal: Control.gap };
const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  /** As high as the tracks of "Trimmen" with their length line, so nothing jumps between the two. */
  block: { height: TrimLayout.tracksHeight, flexDirection: 'row', gap: Control.gap },
  side: { gap: TrimLayout.trackGap },
  sideButton: { width: Control.height, height: TrimLayout.trackHeight, paddingHorizontal: 0 },
  track: { flex: 1, minWidth: 0, height: HEIGHT },
  add: {
    height: HEIGHT, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.xs,
    borderWidth: 1, borderStyle: 'dashed', borderRadius: Radii.md,
  },
  addText: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  cell,
  two: { ...cell, flexGrow: 2, flexBasis: 5 * Control.gap },
  three: { ...cell, flexGrow: 3, flexBasis: 8 * Control.gap },
  length: { height: Control.height, justifyContent: 'center', paddingHorizontal: 0 },
  seconds: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
  noticeWrap: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  notice: { borderRadius: Radii.pill, paddingHorizontal: Space.md, paddingVertical: Space.xs },
  noticeText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
