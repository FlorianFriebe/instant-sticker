/** The control under an opened "Mein Stil" row: one per style part, built from the editor's own pieces. */
import React, { useState } from 'react';
import { Control } from '../../theme';
import type { LookSettings, MemeTextStyle } from '../../types';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../ui';
import { ColorPanel } from '../EditorScreen/color/ColorPanel';
import { formatNumber } from '../EditorScreen/crop/editorFormat';
import {
  BORDER_GAP_RULER,
  BORDER_RULER,
  CORNER_RULER,
  TEXT_ANIMS,
  TEXT_OUTLINE_RULER,
} from '../EditorScreen/editorOptions';
import { LookTools, type LookTab } from '../EditorScreen/look/LookTools';
import { STYLE_FORMATS, type MyStyle, type StylePart } from '../EditorScreen/myStyle/myStyle';
import { BorderKindButtons } from '../EditorScreen/crop/BorderKindButtons';
import { FontRows } from '../EditorScreen/text/FontRows';

interface MyStyleEditorProps {
  part: StylePart;
  draft: MyStyle;
  onPatch: (p: Partial<MyStyle>) => void;
  onPatchText: (p: Partial<MemeTextStyle>) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

export const MyStyleEditor: React.FC<MyStyleEditorProps> = ({
  part,
  draft,
  onPatch,
  onPatchText,
  recentColors,
  onRememberColor,
}) => {
  const [lookTab, setLookTab] = useState<LookTab>('filter');
  const text = draft.textStyle;

  const color = (id: string, value: string, onSelect: (hex: string) => void) => (
    <ColorPanel
      id={id}
      value={value}
      onSelect={(hex) => {
        if (hex) onSelect(hex);
      }}
      slots={7}
      size={Control.swatchWide}
      recent={recentColors}
      onRemember={onRememberColor}
    />
  );

  switch (part) {
    case 'format':
      return (
        <ToolRows>
          {[STYLE_FORMATS.slice(0, 4), STYLE_FORMATS.slice(4)].map((row, i) => (
            <ToolRow key={i} label={i === 0 ? 'Zuschnitt' : undefined}>
              {row.map((f) => (
                <EditorButton
                  key={f.value}
                  label={f.label}
                  selected={draft.aspectLock === f.value}
                  onPress={() => onPatch({ aspectLock: f.value })}
                />
              ))}
            </ToolRow>
          ))}
        </ToolRows>
      );
    case 'corner':
      return (
        <ToolRows>
          <ToolRow label="Rundung">
            <ScrubRuler
            compact
            value={Math.round(draft.cornerRadiusRatio * 1000) / 10}
            min={CORNER_RULER.min}
            max={CORNER_RULER.max}
            step={CORNER_RULER.step}
            stops={CORNER_RULER.stops}
            resetValue={CORNER_RULER.reset}
            onChange={(v) => onPatch({ cornerRadiusRatio: v / 100 })}
            format={(v) => `${formatNumber(v)} %`}
            accessibilityLabel="Rundung der Ecken"
            />
          </ToolRow>
        </ToolRows>
      );
    case 'border':
      return (
        <ToolRows>
          <ToolRow label="Dicke">
            <ScrubRuler
            compact
            value={draft.borderWidthPx}
            min={BORDER_RULER.min}
            max={BORDER_RULER.max}
            step={BORDER_RULER.step}
            stops={BORDER_RULER.stops}
            onChange={(v) => onPatch({ borderWidthPx: v })}
            format={(v) => (v === 0 ? 'Aus' : `${v} px`)}
            accessibilityLabel="Dicke der Kontur"
            />
          </ToolRow>
        </ToolRows>
      );
    case 'borderKind':
      return <ToolRow label="Art"><BorderKindButtons value={draft.borderKind ?? 'smooth'} onChange={(borderKind) => onPatch({ borderKind })} /></ToolRow>;
    case 'borderGap':
      return <ToolRow label="Abstand"><ScrubRuler compact {...BORDER_GAP_RULER} resetValue={0} value={draft.borderGapPx ?? 0}
        onChange={(borderGapPx) => onPatch({ borderGapPx })} format={(v) => `${v} px`} accessibilityLabel="Abstand der Kontur" /></ToolRow>;
    case 'borderColor':
      return color('style-border', draft.borderColor, (hex) => onPatch({ borderColor: hex }));
    case 'font':
      return (
        <ToolRows>
          <FontRows textStyle={text} onChange={onPatchText} />
        </ToolRows>
      );
    case 'textColor':
      return color('style-text', text.color, (hex) => onPatchText({ color: hex }));
    case 'textOutline':
      return (
        <ToolRows>
          <ToolRow label="Dicke">
            <ScrubRuler
              compact
              value={text.outlinePx}
              min={TEXT_OUTLINE_RULER.min}
              max={TEXT_OUTLINE_RULER.max}
              step={TEXT_OUTLINE_RULER.step}
              stops={TEXT_OUTLINE_RULER.stops}
              resetValue={TEXT_OUTLINE_RULER.reset}
              onChange={(v) => onPatchText({ outlinePx: v })}
              format={(v) => (v <= 0 ? 'Aus' : `${v} px`)}
              accessibilityLabel="Dicke der Textkontur"
            />
          </ToolRow>
          {color('style-outline', text.outlineColor, (hex) => onPatchText({ outlineColor: hex }))}
        </ToolRows>
      );
    case 'effect':
      return (
        <ToolRows>
          <ToolRow label="Effekt">
            {TEXT_ANIMS.map((a) => (
              <EditorButton
                key={a.value}
                label={a.short}
                selected={(text.anim ?? 'none') === a.value}
                onPress={() => onPatchText({ anim: a.value })}
                accessibilityLabel={`Effekt ${a.label}`}
              />
            ))}
          </ToolRow>
        </ToolRows>
      );
    case 'look':
      return (
        <LookTools
          look={draft.look}
          onChange={(p: Partial<LookSettings>) => onPatch({ look: { ...draft.look, ...p } })}
          tab={lookTab}
          onSelectTab={setLookTab}
          thumbUri={null}
        />
      );
  }
};
