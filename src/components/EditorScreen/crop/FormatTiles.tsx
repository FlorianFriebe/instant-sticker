import type React from 'react';
import { useState } from 'react';
import { Check, Minus, Plus, Sparkle } from '../../../icons';
import { haptic } from '../../../motion';
import { EditorButton, ToolRow, ToolRows } from '../../ui';
import type { AspectLock, UnlockedCropMode } from '../../../types';
import { CUSTOM_ASPECT_MAX, FORMAT_PRESETS } from '../editorOptions';

interface FormatTilesProps {
  aspectLock: AspectLock;
  unlockedCropMode: UnlockedCropMode;
  customAspect: { w: number; h: number };
  onChangeCustomAspect: (next: { w: number; h: number }) => void;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  onFull: () => void;
}

const ICON = 15;

export const isCustomAspect = (lock: AspectLock) => lock !== 'free' && !FORMAT_PRESETS.some((p) => p.value === lock);

/**
 * "Zuschnitt → Format" as two rows of editor buttons: Auto (smart crop), Voll, Frei,
 * then 1:1, 4:5 and an own format whose width and height steps apply right away. While the own
 * format is edited, its Breite and Höhe steppers take the two rows, with ✓ to close.
 */
export function FormatTiles({
  aspectLock,
  unlockedCropMode,
  customAspect,
  onChangeCustomAspect,
  onSelectAspect,
  onAutoCrop,
  onFull,
}: FormatTilesProps) {
  const custom = isCustomAspect(aspectLock);
  const selected = aspectLock === 'free' ? unlockedCropMode : null;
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
  const stepper = (side: 'w' | 'h', label: string, end?: React.ReactNode) => (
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
      {end}
    </ToolRow>
  );
  const choose = (fn: () => void) => () => {
    setEditing(false);
    fn();
  };

  const merken = (
    <EditorButton
      square
      selected
      accessibilityLabel="Eigenes Format merken"
      icon={(c) => <Check size={ICON} color={c} weight="bold" />}
      onPress={() => {
        haptic('success');
        setEditing(false);
      }}
    />
  );

  // Editing the own format: Breite and Höhe take the two rows (the grid has no room for more, #273).
  if (custom && editing) {
    return (
      <ToolRows>
        {stepper('w', 'Breite')}
        {stepper('h', 'Höhe', merken)}
      </ToolRows>
    );
  }

  return (
    <ToolRows>
      <ToolRow label="Zuschnitt">
        <EditorButton
          label="Auto"
          accessibilityLabel="Format Auto"
          selected={selected === 'auto'}
          icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
          onPress={choose(onAutoCrop)}
        />
        <EditorButton label="Voll" accessibilityLabel="Format Voll" selected={selected === 'full'} onPress={choose(onFull)} />
        <EditorButton
          label="Frei"
          accessibilityLabel="Format Frei"
          selected={selected === 'free'}
          onPress={choose(() => onSelectAspect('free'))}
        />
      </ToolRow>
      <ToolRow label="Verhältnis">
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
            if (custom) setEditing(true);
            else {
              setEditing(true);
              applyCustom(customAspect);
            }
          }}
        />
      </ToolRow>
    </ToolRows>
  );
}
