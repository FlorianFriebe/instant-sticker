/** "Zuschnitt → Rundung": Eckig, TikTok and an own value as buttons, then the compact ruler. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { CORNER_RULER } from '../editorOptions';
import { formatNumber } from './editorFormat';
import { CORNER_SQUARE, CORNER_TIKTOK, cornerChoice, type CornerChoice } from './cornerPresets';

interface CornerToolsProps {
  /** Rounding in percent of the shorter crop side. */
  percent: number;
  onChange: (percent: number) => void;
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
export const CornerTools: React.FC<CornerToolsProps> = ({ percent, onChange, own, onFollowOwn, onSaveOwn }) => {
  const choice = cornerChoice(percent, own);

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
        onPress={() => onChange(value)}
      />
    );
  };

  return (
    <ToolRows>
      <ToolRow label="Ecken">
        {button('square', 'Eckig', CORNER_SQUARE)}
        {button('tiktok', 'TikTok', CORNER_TIKTOK)}
        {button('own', 'Eigene', own, pct(own), pct(own))}
      </ToolRow>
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
            onChange(v);
            onFollowOwn(v);
          }}
          onChangeEnd={onSaveOwn}
          format={pct}
          accessibilityLabel="Rundung der Ecken"
        />
      </ToolRow>
    </ToolRows>
  );
};

const styles = StyleSheet.create({
  glyph: { width: GLYPH, height: GLYPH, borderWidth: 2 },
});
