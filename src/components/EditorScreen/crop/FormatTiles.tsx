import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { Check, Minus, Plus, Sparkle } from '../../../icons';
import { haptic } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize } from '../../../theme';
import { EditorButton, ToolRow, ToolRows } from '../../ui';
import type { AspectLock, NormalizedCrop } from '../../../types';
import { CUSTOM_ASPECT_MAX, FORMAT_PRESETS } from '../editorOptions';

interface FormatTilesProps {
  aspectLock: AspectLock;
  crop: NormalizedCrop;
  customAspect: { w: number; h: number };
  onChangeCustomAspect: (next: { w: number; h: number }) => void;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  onFull: () => void;
}

const ICON = 15;

export const isFullCrop = (c: NormalizedCrop) => c.x < 0.002 && c.y < 0.002 && c.width > 0.996 && c.height > 0.996;
export const isCustomAspect = (lock: AspectLock) => lock !== 'free' && !FORMAT_PRESETS.some((p) => p.value === lock);

/**
 * "Zuschnitt → Format" as two rows of editor buttons: Auto (smart crop), Voll, Frei,
 * then 1:1, 4:5 and an own format whose width and height steps apply right away.
 */
export function FormatTiles({
  aspectLock,
  crop,
  customAspect,
  onChangeCustomAspect,
  onSelectAspect,
  onAutoCrop,
  onFull,
}: FormatTilesProps) {
  const { colors } = useTheme();
  const custom = isCustomAspect(aspectLock);
  const full = aspectLock === 'free' && isFullCrop(crop);
  const [editing, setEditing] = useState(false);

  const applyCustom = (next: { w: number; h: number }) => {
    onChangeCustomAspect(next);
    onSelectAspect(`${next.w}:${next.h}`);
  };
  const step = (side: 'w' | 'h', delta: number) => {
    const v = Math.min(CUSTOM_ASPECT_MAX, Math.max(1, customAspect[side] + delta));
    if (v === customAspect[side]) return;
    haptic('tick');
    applyCustom({ ...customAspect, [side]: v });
  };
  const stepper = (side: 'w' | 'h', label: string) => (
    <ToolRow label={label}>
      <EditorButton
        square
        accessibilityLabel={`${label} kleiner`}
        icon={(c) => <Minus size={ICON} color={c} weight="bold" />}
        onPress={() => step(side, -1)}
      />
      <EditorButton label={String(customAspect[side])} accessibilityLabel={`${label} ${customAspect[side]}`} onPress={() => {}} />
      <EditorButton
        square
        accessibilityLabel={`${label} größer`}
        icon={(c) => <Plus size={ICON} color={c} weight="bold" />}
        onPress={() => step(side, 1)}
      />
    </ToolRow>
  );
  const choose = (fn: () => void) => () => {
    setEditing(false);
    fn();
  };

  return (
    <ToolRows>
      <ToolRow label="Format">
        <EditorButton
          label="Auto"
          accessibilityLabel="Format Auto"
          icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
          onPress={choose(onAutoCrop)}
        />
        <EditorButton label="Voll" accessibilityLabel="Format Voll" selected={full} onPress={choose(onFull)} />
        <EditorButton
          label="Frei"
          accessibilityLabel="Format Frei"
          selected={aspectLock === 'free' && !full}
          onPress={choose(() => onSelectAspect('free'))}
        />
      </ToolRow>
      <ToolRow label="Seiten">
        {FORMAT_PRESETS.filter((p) => p.value !== 'free').map((p) => (
          <EditorButton
            key={p.value}
            label={p.label}
            accessibilityLabel={`Format ${p.label}`}
            selected={aspectLock === p.value}
            onPress={choose(() => onSelectAspect(p.value))}
          />
        ))}
        <EditorButton
          label={custom ? aspectLock : 'Eigenes'}
          accessibilityLabel="Format Eigenes"
          selected={custom}
          drop={custom}
          onPress={() => {
            if (custom) setEditing((e) => !e);
            else {
              setEditing(true);
              applyCustom(customAspect);
            }
          }}
        />
      </ToolRow>
      {custom && editing ? (
        <>
          {stepper('w', 'Breite')}
          {stepper('h', 'Höhe')}
          <ToolRow>
            <EditorButton
              label="Merken"
              selected
              icon={(c) => <Check size={ICON} color={c} weight="bold" />}
              onPress={() => {
                haptic('success');
                setEditing(false);
              }}
            />
          </ToolRow>
        </>
      ) : null}
      <Text style={[styles.hint, { color: colors.textSecondary }]}>Im Bild die Ecken ziehen · zwei Finger zoomen</Text>
    </ToolRows>
  );
}

const styles = StyleSheet.create({
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
