/**
 * "Trimmen → Frames": every frame of the range as a small picture. Tap one (or step with ‹ ›)
 * to choose it, then take it out ("Weg") or show it twice as long ("Länger").
 */
import { useRef, useState } from 'react';
import { Image, ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Text } from '../../ui/Text';
import { CaretLeft, CaretRight } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import type { StripFrame } from '../../../types';
import { EditorButton, ToolRow, ToolRows } from '../../ui';
import { canDrop, frameLabel, markOf, stepIndex } from './frameEditMath';

interface FramesPanelProps {
  /** null while the frames load. */
  frames: StripFrame[] | null;
  drops: number[];
  holds: number[];
  onToggleDrop: (atMs: number) => void;
  onToggleHold: (atMs: number) => void;
  /** A frame was chosen: show it on the canvas (videos). */
  onShow: (atMs: number) => void;
}

const THUMB = 44;
const ICON = 15;

export function FramesPanel({ frames, drops, holds, onToggleDrop, onToggleHold, onShow }: FramesPanelProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [chosen, setChosen] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const list = frames ?? [];
  // A shorter strip (range changed) keeps the choice on its last frame.
  const index = Math.max(0, Math.min(chosen, list.length - 1));
  const current = list[index];
  const times = list.map((f) => f.atMs);
  const dropped = list.filter((f) => drops.includes(f.atMs)).length;

  const choose = (i: number) => {
    setChosen(i);
    const f = list[i];
    if (f) onShow(f.atMs);
    scroll.current?.scrollTo({ x: Math.max(0, i * (THUMB + Space.xs) - THUMB * 2), animated: !reducedMotion });
  };

  if (frames === null || list.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.control }]}>
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          {frames === null ? 'Frames werden geladen …' : 'Frames konnten nicht gelesen werden.'}
        </Text>
      </View>
    );
  }

  const mark = current ? markOf(current.atMs, drops, holds) : 'normal';
  return (
    <ToolRows>
      <View style={styles.stripRow}>
        <ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
          {list.map((f, i) => {
            const m = markOf(f.atMs, drops, holds);
            const on = i === index;
            return (
              <PressableScale
                key={f.atMs}
                onPress={() => choose(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Frame ${i + 1}${m === 'drop' ? ', weg' : m === 'hold' ? ', länger' : ''}`}
                style={[styles.thumbBox, { borderColor: on ? colors.selection : 'transparent' }]}
              >
                <Image source={{ uri: f.uri }} style={[styles.thumb, m === 'drop' && styles.dropped]} />
                {m !== 'normal' ? (
                  <View style={[styles.tag, { backgroundColor: m === 'drop' ? colors.textPrimary : colors.accent }]}>
                    <Text style={[styles.tagText, { color: m === 'drop' ? colors.bg : colors.accentOn }]}>
                      {m === 'drop' ? '×' : '2×'}
                    </Text>
                  </View>
                ) : null}
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
      <Text accessibilityLiveRegion="polite" style={[styles.note, { color: colors.textSecondary }]}>
        {frameLabel(index, list.length, dropped)}
      </Text>
      <ToolRow label="Frame">
        <EditorButton
          square
          grow={false}
          accessibilityLabel="Ein Frame zurück"
          disabled={index === 0}
          onPress={() => choose(stepIndex(index, -1, list.length))}
          icon={(c) => <CaretLeft size={ICON} color={c} weight="bold" />}
        />
        <EditorButton
          label="Weg"
          selected={mark === 'drop'}
          disabled={!current || !canDrop(current.atMs, times, drops)}
          onPress={() => current && onToggleDrop(current.atMs)}
        />
        <EditorButton
          label="Länger"
          selected={mark === 'hold'}
          disabled={mark === 'drop'}
          onPress={() => current && onToggleHold(current.atMs)}
        />
        <EditorButton
          square
          grow={false}
          accessibilityLabel="Ein Frame weiter"
          disabled={index >= list.length - 1}
          onPress={() => choose(stepIndex(index, 1, list.length))}
          icon={(c) => <CaretRight size={ICON} color={c} weight="bold" />}
        />
      </ToolRow>
    </ToolRows>
  );
}

const styles = StyleSheet.create({
  stripRow: { flexDirection: 'row' },
  strip: { gap: Space.xs },
  thumbBox: { borderWidth: 2, borderRadius: Radii.sm, overflow: 'hidden' },
  thumb: { width: THUMB, height: THUMB },
  dropped: { opacity: 0.3 },
  tag: { position: 'absolute', right: 0, bottom: 0, paddingHorizontal: Space.xs, borderTopLeftRadius: Radii.sm },
  tagText: { fontFamily: Fonts.bold, fontSize: FontSize.xs },
  note: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  empty: { borderRadius: Radii.control, padding: Space.md, alignItems: 'center' },
});
