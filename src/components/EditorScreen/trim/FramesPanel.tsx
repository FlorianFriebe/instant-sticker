/** Selects, trims, and retimes individual animation frames within the editor's fixed tools area. */
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Star, Trash, X } from '../../../icons';
import { haptic, PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, TrimLayout } from '../../../theme';
import type { FrameDurationEdit, FrameDurationFactor, StripFrame } from '../../../types';
import { EditorButton, ToolRow } from '../../ui';
import { Text } from '../../ui/Text';
import { changeFrameDrops, frameStatus } from './frameEditMath';

interface FramesPanelProps {
  frames: StripFrame[] | null;
  drops: number[];
  factors: FrameDurationEdit[];
  onToggleDrop: (selection: number[], available: number[]) => void;
  onSetFactor: (selection: number[], factor: FrameDurationFactor) => void;
  onShow: (atMs: number) => void;
  onMakeStill: (atMs: number) => void;
  stillFrameMs?: number;
  stillBusy: boolean;
}

const durations = [
  { factor: 0.5, label: '½×' },
  { factor: 1, label: '1×' },
  { factor: 2, label: '2×' },
  { factor: 4, label: '4×' },
] as const;

export function useFrameSelection({
  frames, drops, factors, onToggleDrop, onSetFactor, onShow, onMakeStill, stillFrameMs, stillBusy,
}: FramesPanelProps) {
  const [picked, setPicked] = useState<number[]>([]);
  const [multi, setMulti] = useState(false);
  const times = frames?.map(({ atMs }) => atMs) ?? [];
  const known = picked.filter((atMs) => times.includes(atMs));
  const shown = known.length ? known : multi || !times.length ? [] : [times[0]!];
  const status = times.length ? frameStatus(times, shown, drops) : null;
  const current = shown.at(-1);
  const durationFor = (atMs: number) => factors.find((edit) => edit.atMs === atMs)?.factor ?? 1;
  const allDropped = shown.length > 0 && shown.every((atMs) => drops.includes(atMs));
  const canDrop = changeFrameDrops(drops, shown, times) !== drops;
  const select = (atMs: number, extended: boolean) => {
    if (extended) {
      setMulti(true);
      haptic('dragStart');
    }
    const next = extended ? [...known.filter((time) => time !== atMs), atMs]
      : multi ? known.includes(atMs) ? known.filter((time) => time !== atMs) : [...known, atMs]
        : [atMs];
    if (!next.length) setMulti(false);
    setPicked(next);
    if (next.includes(atMs)) onShow(atMs);
  };

  return {
    frames, drops, stillFrameMs, stillBusy, status, shown, current, durationFor, allDropped, canDrop, select,
    setFactor: (factor: FrameDurationFactor) => onSetFactor(shown, factor),
    toggleDrop: () => onToggleDrop(shown, times),
    makeStill: () => { if (current !== undefined) onMakeStill(current); },
  };
}

export type FrameSelection = ReturnType<typeof useFrameSelection>;

/** The selectable frames inside the trim timeline. */
export function FrameTimeline({ selection }: { selection: FrameSelection }) {
  const { colors } = useTheme();
  const { frames, drops, stillFrameMs, shown, select } = selection;
  if (!frames?.length) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.control }]}>
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          {frames === null ? 'Frames werden geladen …' : 'Frames konnten nicht gelesen werden.'}
        </Text>
      </View>
    );
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {frames.map((frame, i) => {
        const removed = drops.includes(frame.atMs);
        const isStill = frame.atMs === stillFrameMs;
        const selected = shown.includes(frame.atMs);
        return (
          <PressableScale key={frame.atMs}
            onPress={() => select(frame.atMs, false)} onLongPress={() => select(frame.atMs, true)}
            accessibilityRole="button" accessibilityState={{ selected }}
            accessibilityLabel={`Frame ${i + 1}${removed ? ', weg' : ''}${isStill ? ', Standbild' : ''}`}
            style={[styles.thumbBox, { borderColor: selected ? colors.selection : 'transparent' }]}
          >
            <Image source={{ uri: frame.uri }} style={[styles.thumbnail, removed && styles.removed]} />
            {removed ? <View style={[styles.removalTag, { backgroundColor: colors.controlOn }]}><X size={TrimLayout.stillGlyph} color={colors.controlOnText} /></View> : null}
            {isStill ? <View style={[styles.stillTag, { backgroundColor: colors.controlOn }]}><Star size={TrimLayout.stillGlyph} weight="fill" color={colors.controlOnText} /></View> : null}
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

export function FrameActions({ selection }: { selection: FrameSelection }) {
  const { shown, durationFor, allDropped, canDrop, current, stillBusy, setFactor, toggleDrop, makeStill } = selection;
  return (
    <ToolRow label="Dauer">
      {durations.map(({ factor, label }) => (
        <EditorButton key={factor} label={label} style={styles.factor}
          disabled={!shown.length} selected={!allDropped && shown.length > 0 && shown.every((atMs) => durationFor(atMs) === factor)}
          onPress={() => setFactor(factor)} />
      ))}
      <EditorButton square accessibilityLabel="Als Standbild"
        disabled={current === undefined || stillBusy} icon={(c) => <Star size={16} color={c} />}
        onPress={makeStill} />
      <EditorButton square accessibilityLabel={allDropped ? 'Frames wieder zeigen' : 'Frames weg'}
        selected={allDropped} disabled={!canDrop} icon={(c) => <Trash size={16} color={c} />}
        onPress={toggleDrop} />
    </ToolRow>
  );
}

const styles = StyleSheet.create({
  strip: { flexGrow: 1, gap: Space.xxs },
  thumbBox: { borderWidth: TrimLayout.frameSelection, borderRadius: Radii.sm, flexGrow: 1, width: TrimLayout.frameWidth, overflow: 'hidden' },
  thumbnail: { width: '100%', height: '100%' },
  removed: { opacity: 0.3 },
  stillTag: { position: 'absolute', right: 0, top: 0, width: TrimLayout.stillBadge, height: TrimLayout.stillBadge, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  removalTag: { position: 'absolute', right: 0, bottom: 0, borderTopLeftRadius: Radii.sm, paddingHorizontal: Space.xxs },
  factor: { paddingHorizontal: 0 },
  note: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  empty: { flex: 1, justifyContent: 'center', borderRadius: Radii.control, padding: Space.sm, alignItems: 'center' },
});
