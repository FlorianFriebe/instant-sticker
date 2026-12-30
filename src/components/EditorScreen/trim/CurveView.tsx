/**
 * "Kurven" (#420): the timeline zoomed to the trimmed range, with the tempo as a white line on the
 * pictures and the volume as a dark line on the sound. A tap sets a point, dragging moves it, a long
 * press switches it between "Kurve" and "Hart"; dragging beside the points moves the playhead.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Colors, Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import { Text } from '../../ui/Text';
import { SoundWave } from '../sound/SoundWave';
import { PlayLine } from './ClipCard';
import type { StickerSound } from '../sound/useStickerSound';
import { CurveLine, RangePictures } from './CurveLines';
import type { CurveKind } from './curveMath';
import { addPoint, type CurveAxis, hitPoint, isStop, movePoint, msOf, switchPoint, valueOf, xOf, yOf } from './curveTouch';
import { anchorOf, pointFrom, type TouchAnchor } from './trackTouch';
import type { Curves } from './useCurves';
import { useBackGestureGuard } from './useBackGestureGuard';

interface CurveViewProps {
  curves: Curves;
  sound: StickerSound;
  startMs: number;
  endMs: number;
  /** The clip's pictures and playhead; missing for a still image, whose sound track fills the view. */
  clip?: {
    durationMs: number;
    thumbnails: string[];
    playheadMs: number;
    /** Time the canvas shows while the playhead is dragged (null = play normally). */
    onScrubChange: (ms: number | null) => void;
    onPark: (ms: number) => void;
  };
}

const HEIGHT = 2 * TrimLayout.trackHeight + TrimLayout.trackGap;
const SOUND_TOP = TrimLayout.trackHeight + TrimLayout.trackGap;
const MOVE_SLOP = 6;
const LONG_PRESS_MS = 420;
const BUBBLE_MS = 900;
const BUBBLE_WIDTH = 60;

interface Touch extends TouchAnchor {
  kind: CurveKind;
  /** Point under the finger; null = empty track. */
  index: number | null;
  /** A long press switched the point: the rest of the touch does nothing. */
  held: boolean;
  moved: boolean;
}

export function CurveView({ curves, sound, startMs, endMs, clip }: CurveViewProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [dragMs, setDragMs] = useState<number | null>(null);
  const [bubble, setBubble] = useState<{ x: number; y: number; text: string } | null>(null);
  const { ref: guardRef, onLayout: guardLayout } = useBackGestureGuard();
  const axis: CurveAxis = useMemo(() => ({ startMs, endMs, width }), [startMs, endMs, width]);
  const soundOn = sound.source !== 'off';
  const pictureHeight = soundOn ? TrimLayout.trackHeight : HEIGHT;
  const soundTop = clip ? SOUND_TOP : 0;
  const soundHeight = clip ? TrimLayout.trackHeight : HEIGHT;
  const touch = useRef<Touch | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clearTimer, []);
  useEffect(() => {
    if (!bubble) return;
    const t = setTimeout(() => setBubble(null), BUBBLE_MS);
    return () => clearTimeout(t);
  }, [bubble]);

  const top = (kind: CurveKind) => (kind === 'tempo' ? 0 : soundTop);
  const height = (kind: CurveKind) => (kind === 'tempo' ? pictureHeight : soundHeight);

  const grant = (e: GestureResponderEvent) => {
    const at = anchorOf(e);
    const { x, y } = at;
    const kind: CurveKind = soundOn && y >= soundTop ? 'volume' : 'tempo';
    const index = hitPoint(kind, curves.points(kind), axis, height(kind), x, y - top(kind));
    touch.current = { ...at, kind, index, held: false, moved: false };
    clearTimer();
    if (index === null) return;
    curves.select({ kind, index });
    timer.current = setTimeout(() => {
      const t = touch.current;
      const point = curves.points(kind)[index];
      if (!t || t.moved || !point) return;
      t.held = true;
      haptic('dragStart');
      curves.setPoints(kind, switchPoint(curves.points(kind), index));
      setBubble({ x: xOf(axis, point.ms), y: top(kind) + yOf(kind, point.value, height(kind)), text: point.hard ? 'Kurve' : 'Hart' });
    }, LONG_PRESS_MS);
  };

  const move = (e: GestureResponderEvent) => {
    const t = touch.current;
    if (!t || t.held) return;
    const { x, y } = pointFrom(t, e);
    if (!t.moved && Math.hypot(x - t.x, y - t.y) <= MOVE_SLOP) return;
    t.moved = true;
    clearTimer();
    const ms = msOf(axis, x);
    if (t.index === null) {
      if (!clip) return;
      setDragMs(ms);
      clip.onScrubChange(ms);
      return;
    }
    const points = curves.points(t.kind);
    const value = valueOf(t.kind, y - top(t.kind), height(t.kind));
    if (value !== points[t.index]?.value && isStop(t.kind, value)) haptic('snap');
    curves.setPoints(t.kind, movePoint(points, t.index, axis, ms, value));
  };

  const release = (commit: boolean) => {
    clearTimer();
    const t = touch.current;
    touch.current = null;
    if (dragMs !== null) {
      if (commit) clip?.onPark(dragMs);
      clip?.onScrubChange(null);
      setDragMs(null);
      return;
    }
    if (!commit || !t || t.moved || t.index !== null) return;
    const added = addPoint(curves.points(t.kind), axis, msOf(axis, t.x), valueOf(t.kind, t.y - top(t.kind), height(t.kind)));
    if (!added) return;
    curves.setPoints(t.kind, added.points);
    curves.select({ kind: t.kind, index: added.index });
  };

  const selected = (kind: CurveKind) => (curves.selected?.kind === kind ? curves.selected.index : null);
  // The wave runs over the same stretch as the curve above it.
  const waveWidth = Math.max(0, width - 2 * TrimLayout.curveInset);
  // Only the part that plays; an unlinked sound may be shorter than the clip.
  const whole = !clip || sound.placement.linked;
  const soundLeft = whole ? TrimLayout.curveInset : xOf(axis, Math.max(startMs, sound.placement.fromMs));
  const soundRight = Math.max(soundLeft, whole ? width - TrimLayout.curveInset : xOf(axis, Math.min(endMs, sound.placement.toMs)));
  const headX = clip ? xOf(axis, Math.min(endMs, Math.max(startMs, dragMs ?? clip.playheadMs))) : null;
  return (
    <View>
      <View
        ref={guardRef}
        style={[styles.strip, { backgroundColor: colors.thumb }]}
        onLayout={(e) => { setWidth(e.nativeEvent.layout.width); guardLayout(); }}
        accessibilityLabel="Kurven"
        accessibilityHint="Tippen setzt einen Punkt, ziehen verschiebt ihn, lange drücken wechselt zwischen Kurve und Hart."
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={grant}
        onResponderMove={move}
        onResponderRelease={() => release(true)}
        onResponderTerminate={() => release(false)}
      >
        {width > 0 ? (
          <>
            {clip ? (
              <View pointerEvents="none" style={[styles.track, { top: 0, height: pictureHeight }]}>
                <RangePictures thumbnails={clip.thumbnails} durationMs={clip.durationMs} axis={axis} />
                <View style={styles.shade} />
                <CurveLine kind="tempo" points={curves.shown.tempo} base={curves.base('tempo')} axis={axis}
                  height={pictureHeight} selected={selected('tempo')} guides={!soundOn} />
              </View>
            ) : null}
            {soundOn ? (
              <View pointerEvents="none" style={[styles.track, { top: soundTop, height: soundHeight, backgroundColor: colors.control }]}>
                <View style={[styles.wave, { left: soundLeft, width: soundRight - soundLeft }]}>
                  <View style={[styles.wholeWave, { left: TrimLayout.curveInset - soundLeft, width: waveWidth }]}>
                    <SoundWave info={sound.laneInfo} shiftMs={sound.placement.shiftMs - startMs} videoDurationMs={endMs - startMs}
                      width={waveWidth} height={soundHeight} color={sound.silenced ? colors.handle : colors.textPrimary} />
                  </View>
                </View>
                <CurveLine kind="volume" points={curves.shown.volume} base={curves.base('volume')} axis={axis}
                  height={soundHeight} selected={selected('volume')} />
              </View>
            ) : null}
            <View pointerEvents="none" style={[styles.frame, { borderColor: colors.accent }]} />
            {headX !== null ? <PlayLine x={headX} /> : null}
          </>
        ) : null}
      </View>
      {bubble ? (
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.bubble, {
          backgroundColor: colors.inverse,
          left: Math.min(width - BUBBLE_WIDTH, Math.max(0, bubble.x - BUBBLE_WIDTH / 2)),
          top: bubble.y - TrimLayout.trackHeight - Space.sm,
        }]}>
          <Text style={[styles.bubbleText, { color: colors.inverseText }]}>{bubble.text}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { height: HEIGHT, borderRadius: Radii.control, overflow: 'hidden' },
  track: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: Colors.overlaySoft },
  wave: { position: 'absolute', top: 0, bottom: 0, opacity: 0.45, overflow: 'hidden' },
  wholeWave: { position: 'absolute', top: 0, bottom: 0 },
  frame: {
    ...StyleSheet.absoluteFill, borderRadius: Radii.control, borderTopWidth: 3, borderBottomWidth: 3,
    borderLeftWidth: TrimLayout.curveEdge, borderRightWidth: TrimLayout.curveEdge,
  },
  bubble: { position: 'absolute', width: BUBBLE_WIDTH, alignItems: 'center', borderRadius: Radii.pill, paddingVertical: Space.xs },
  bubbleText: { fontFamily: Fonts.bold, fontSize: FontSize.sm },
});
