/** "Zuschnitt → Rundung": Eckig, TikTok and an own value as buttons, then the compact ruler. */
import React, { useState } from 'react';
import type { CornerRadii } from '../../../types';
import { PaintBucket } from '../../../icons';
import { CornerSelection } from './CornerSelection';
import { ALL_CORNERS, selectedMixed, selectedRadius } from './cornerRoundingMath';
import { StyleSheet, View } from 'react-native';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { CORNER_RULER } from '../editorOptions';
import { formatNumber } from './editorFormat';
import { CORNER_SQUARE, CORNER_TIKTOK, cornerChoice, type CornerChoice } from './cornerPresets';

interface CornerToolsProps {
  /** Rounding in percent of the shorter crop side. */
  radii: CornerRadii;
  onChange: (mask: number, ratio: number) => void;
  fillActive: boolean;
  onOpenFill: () => void;
  /** The saved "Eigene" value (%). */
  own: number;
  /** The ruler moved: "Eigene" follows it. */
  onFollowOwn: (percent: number) => void;
  /** The ruler settled: store "Eigene". */
  onSaveOwn: (percent: number) => void;
}

const GLYPH = 14;
/** Largest corner radius of the small shape glyph (a 30 % rounding draws as a circle-ish square). */
const GLYPH_MAX_RADIUS = GLYPH / 2;

const pct = (v: number) => `${formatNumber(v)} %`;

/**
 * "Rundung": three quick buttons (Eckig, TikTok, and the own value shown as icon + %) above the ruler. Moving the
 * ruler away from Eckig/TikTok lands on "Eigene", which remembers the value.
 */
export const CornerTools: React.FC<CornerToolsProps> = ({ radii, onChange, own, onFollowOwn, onSaveOwn, fillActive, onOpenFill }) => {
  const [selection, setSelection] = useState(ALL_CORNERS);
  const percent = Math.round(selectedRadius(radii, selection) * 1000) / 10;
  const mixed = selectedMixed(radii, selection);
  const choice = mixed ? null : cornerChoice(percent, own);

  /** `label` is spoken; `shown` replaces it on the button ("Eigene" only shows its value). */
  const button = (key: CornerChoice, label: string, value: number, detail?: string, shown: string = label) => {
    const radius = Math.min(GLYPH_MAX_RADIUS, (GLYPH * value) / CORNER_RULER.max);
    return (
      <EditorButton
        key={key}
        label={shown}
        value={shown === label ? detail : undefined}
        selected={choice === key}
        accessibilityLabel={`Rundung ${label}${detail ? ` ${detail}` : ''}`}
        icon={(c) => <View style={[styles.glyph, { borderColor: c, borderRadius: radius }]} />}
        onPress={() => onChange(selection, value / 100)}
      />
    );
  };

  return (
    <ToolRows>
      <ToolRow label="Vorlage">
        {button('square', 'Eckig', CORNER_SQUARE)}
        {button('tiktok', 'TikTok', CORNER_TIKTOK)}
        {button('own', 'Eigene', own, pct(own), pct(own))}
      </ToolRow>
      <CornerSelection value={selection} onChange={setSelection} />
      <ToolRow label="Rundung">
        <ScrubRuler
          compact
          value={percent}
          min={CORNER_RULER.min}
          max={CORNER_RULER.max}
          step={CORNER_RULER.step}
          stops={CORNER_RULER.stops}
          resetValue={CORNER_RULER.reset}
          onChange={(v) => {
            onChange(selection, v / 100);
            onFollowOwn(v);
          }}
          onChangeEnd={onSaveOwn}
          format={(v) => mixed ? '–' : pct(v)}
          accessibilityLabel="Rundung der Ecken"
        />
      </ToolRow>
      <ToolRow label="Hilfe">
        <EditorButton label="Ecken füllen" selected={fillActive} icon={(c) => <PaintBucket size={GLYPH} color={c} weight="bold" />} onPress={onOpenFill} />
      </ToolRow>
    </ToolRows>
  );
};

const styles = StyleSheet.create({
  glyph: { width: GLYPH, height: GLYPH, borderWidth: 2 },
});
