/** "Schrift" and "Stil" rows of the text look (font, B I U S AA), shared by Text and Mein Stil. */
import type React from 'react';
import { Fonts, FontSize, MemeFonts } from '../../../theme';
import type { MemeTextStyle } from '../../../types';
import { EditorButton, ToolRow } from '../../ui';
import { FONT_OPTIONS } from '../editorOptions';

type ToggleKey = 'bold' | 'italic' | 'underline' | 'strike' | 'caps';
const TOGGLES: { key: ToggleKey; label: string; a11y: string }[] = [
  { key: 'bold', label: 'B', a11y: 'Fett' },
  { key: 'italic', label: 'I', a11y: 'Kursiv' },
  { key: 'underline', label: 'U', a11y: 'Unterstrichen' },
  { key: 'strike', label: 'S', a11y: 'Durchgestrichen' },
  { key: 'caps', label: 'AA', a11y: 'Großbuchstaben' },
];
/** Each toggle shows what it does. */
const TOGGLE_LOOK: Record<ToggleKey, object> = {
  bold: { fontFamily: Fonts.bold },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  strike: { textDecorationLine: 'line-through' },
  caps: { fontFamily: Fonts.bold },
};
const FONT_LOOK = Object.fromEntries(FONT_OPTIONS.map((f) => [f.value, { fontFamily: MemeFonts[f.value], fontSize: FontSize.xl }]));

interface FontRowsProps {
  textStyle: MemeTextStyle;
  onChange: (patch: Partial<MemeTextStyle>) => void;
  /** Tablet: control at the end of the "Stil" row (the Kontur ruler). */
  trailing?: React.ReactNode;
  /** B I U S AA as squares (room for `trailing`). */
  squareToggles?: boolean;
}

export function FontRows({ textStyle, onChange, trailing, squareToggles = false }: FontRowsProps) {
  return (
    <>
      <ToolRow label="Schrift">
        {FONT_OPTIONS.map((f) => (
          <EditorButton
            key={f.value}
            label="Aa"
            selected={textStyle.font === f.value}
            labelStyle={FONT_LOOK[f.value]}
            accessibilityLabel={`Schrift ${f.label}`}
            onPress={() => onChange({ font: f.value })}
          />
        ))}
      </ToolRow>
      <ToolRow label="Stil">
        {TOGGLES.map((t) => (
          <EditorButton
            key={t.key}
            label={t.label}
            role="switch"
            square={squareToggles}
            selected={textStyle[t.key]}
            labelStyle={TOGGLE_LOOK[t.key]}
            accessibilityLabel={t.a11y}
            onPress={() => onChange({ [t.key]: !textStyle[t.key] })}
          />
        ))}
        {trailing}
      </ToolRow>
    </>
  );
}
