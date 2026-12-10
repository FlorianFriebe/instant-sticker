/**
 * "Text" in the big tablet card (R1/F2): four rows with nothing folded away. Schrift; Stil with the
 * Kontur ruler beside B I U S AA; one colour row for both colours, where "Aa" (text) or the ring
 * (outline) in front says which one the squares set; Effekt. All buttons of a row share it equally.
 */
import type { MemeTextStyle } from '../../../types';
import { Control } from '../../../theme';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { TEXT_ANIMS, TEXT_OUTLINE_RULER } from '../editorOptions';
import { RingIcon } from '../ToolIcons';
import { FontRows } from './FontRows';
import type { TextColorOpen } from './TextTools';

interface TextGridProps {
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  /** Which colour the squares set: 'outline', otherwise the text colour. */
  target: TextColorOpen;
  onTarget: (target: TextColorOpen) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const ICON = 16;

export function TextGrid({ textStyle, onChangeTextStyle, target, onTarget, recentColors, onRememberColor }: TextGridProps) {
  const px = textStyle.outlinePx;
  const outline = target === 'outline';
  const pick = (hex: string) => {
    if (!outline) onChangeTextStyle({ color: hex });
    // Picking a colour for a text without outline gives it the default one.
    else onChangeTextStyle(px > 0 ? { outlineColor: hex } : { outlineColor: hex, outlinePx: TEXT_OUTLINE_RULER.reset });
  };
  return (
    <ToolRows>
      <FontRows
        textStyle={textStyle}
        onChange={onChangeTextStyle}
        trailing={
          <ScrubRuler
            compact
            value={px}
            min={TEXT_OUTLINE_RULER.min}
            max={TEXT_OUTLINE_RULER.max}
            step={TEXT_OUTLINE_RULER.step}
            stops={TEXT_OUTLINE_RULER.stops}
            resetValue={TEXT_OUTLINE_RULER.reset}
            onChange={(outlinePx) => onChangeTextStyle({ outlinePx })}
            format={(v) => (v <= 0 ? 'Kontur aus' : `Kontur ${v} px`)}
            accessibilityLabel="Dicke der Textkontur"
          />
        }
      />
      <ToolRow label="Farbe">
        <ColorPanel
          id="text-grid-color"
          value={outline ? textStyle.outlineColor : textStyle.color}
          onSelect={(hex) => {
            if (hex) pick(hex);
          }}
          slots={7}
          size={Control.swatch}
          recent={recentColors}
          onRemember={onRememberColor}
          leading={
            <>
              <EditorButton
                grow={false}
                label="Aa"
                swatch={textStyle.color}
                selected={!outline}
                accessibilityLabel="Farbe für den Text"
                onPress={() => onTarget('color')}
              />
              <EditorButton
                grow={false}
                swatch={textStyle.outlineColor}
                icon={(c) => <RingIcon size={ICON} color={c} />}
                selected={outline}
                accessibilityLabel="Farbe für die Kontur"
                onPress={() => onTarget('outline')}
              />
            </>
          }
        />
      </ToolRow>
      <ToolRow label="Effekt">
        {TEXT_ANIMS.map((a) => (
          <EditorButton
            key={a.value}
            label={a.short}
            selected={(textStyle.anim ?? 'none') === a.value}
            accessibilityLabel={`Effekt ${a.label}`}
            onPress={() => onChangeTextStyle({ anim: a.value })}
          />
        ))}
      </ToolRow>
    </ToolRows>
  );
}
