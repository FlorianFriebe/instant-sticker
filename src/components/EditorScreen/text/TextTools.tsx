/**
 * "Text → Text": every setting of the selected text on one page, row by row
 * (Schrift, Stil, Farbe, Effekt). Text and outline colour sit side by side
 * and open their colour squares below; nothing hides behind sub-tabs.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { Control } from '../../../theme';
import type { MemeTextStyle, TextAnim } from '../../../types';
import { CircleDashed, Heartbeat, Prohibit, TextAlignLeft, WaveSine } from '../../../icons';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { FontRows } from './FontRows';
import { TEXT_ANIMS, TEXT_OUTLINE_RULER } from '../editorOptions';

/** Which colour drop button is open under "Farbe". */
export type TextColorOpen = 'color' | 'outline' | null;

interface TextToolsProps {
  /** Look of the selected text, or of the next new text when none is selected. */
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  open: TextColorOpen;
  onToggleOpen: (open: TextColorOpen) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const EFFECT_ICON = 17;

export const TextTools: React.FC<TextToolsProps> = ({
  textStyle,
  onChangeTextStyle,
  open,
  onToggleOpen,
  recentColors,
  onRememberColor,
}) => {
  const px = textStyle.outlinePx;
  const toggle = (which: Exclude<TextColorOpen, null>) => onToggleOpen(open === which ? null : which);

  const panel = (value: string, onPick: (hex: string) => void, id: string) => (
    <ColorPanel
      id={id}
      value={value}
      onSelect={(hex) => {
        if (hex) onPick(hex);
      }}
      slots={7}
      size={Control.swatch}
      recent={recentColors}
      onRemember={onRememberColor}
    />
  );

  return (
    <ToolRows>
      <FontRows textStyle={textStyle} onChange={onChangeTextStyle} />

      <ToolRow label="Farbe">
        <EditorButton
          label="Text"
          swatch={textStyle.color}
          drop
          selected={open === 'color'}
          accessibilityLabel="Textfarbe"
          onPress={() => toggle('color')}
        />
        <EditorButton
          label="Kontur"
          swatch={textStyle.outlineColor}
          value={px <= 0 ? 'Aus' : `${px} px`}
          drop
          selected={open === 'outline'}
          accessibilityLabel="Textkontur"
          onPress={() => toggle('outline')}
        />
      </ToolRow>

      {open === 'color' ? (
        <ToolRow>
          {panel(textStyle.color, (hex) => onChangeTextStyle({ color: hex }), 'text-color')}
        </ToolRow>
      ) : null}
      {open === 'outline' ? (
        <>
          <ToolRow>
            <ScrubRuler
              compact
              value={px}
              min={TEXT_OUTLINE_RULER.min}
              max={TEXT_OUTLINE_RULER.max}
              step={TEXT_OUTLINE_RULER.step}
              stops={TEXT_OUTLINE_RULER.stops}
              resetValue={TEXT_OUTLINE_RULER.reset}
              onChange={(outlinePx) => onChangeTextStyle({ outlinePx })}
              format={(v) => (v <= 0 ? 'Aus' : `${v} px`)}
              accessibilityLabel="Dicke der Textkontur"
            />
          </ToolRow>
          <ToolRow>
            {panel(
              textStyle.outlineColor,
              // Picking a colour for a text without outline gives it the default one.
              (hex) => onChangeTextStyle(px > 0 ? { outlineColor: hex } : { outlineColor: hex, outlinePx: TEXT_OUTLINE_RULER.reset }),
              'outline-color'
            )}
          </ToolRow>
        </>
      ) : null}

      <ToolRow label="Effekt">
        {TEXT_ANIMS.map((a) => {
          const chosen = (textStyle.anim ?? 'none') === a.value;
          return (
            <EditorButton
              key={a.value}
              // Only the chosen effect shows its word, so the row keeps the normal button height.
              label={chosen ? a.short : undefined}
              icon={(c) => <EffectIcon anim={a.value} color={c} />}
              selected={chosen}
              style={chosen ? styles.chosen : null}
              accessibilityLabel={`Effekt ${a.label}`}
              onPress={() => onChangeTextStyle({ anim: a.value })}
            />
          );
        })}
      </ToolRow>
    </ToolRows>
  );
};

const styles = StyleSheet.create({
  /** The chosen effect gets room for its word next to the icon. */
  chosen: { flexGrow: 2.4 },
});

/** Symbol of a text effect; the chosen one shows its short name beside it. */
function EffectIcon({ anim, color }: { anim: TextAnim; color: string }) {
  const Glyph =
    anim === 'fade'
      ? CircleDashed
      : anim === 'wiggle'
        ? WaveSine
        : anim === 'pulse'
          ? Heartbeat
          : anim === 'words'
            ? TextAlignLeft
            : Prohibit;
  return <Glyph size={EFFECT_ICON} color={color} weight="bold" />;
}
