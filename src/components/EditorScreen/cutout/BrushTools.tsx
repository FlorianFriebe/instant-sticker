/** "Freistellen → Pinsel": Behalten, Entfernen or Kreis, the brush size or the kind of ring, and Zurück. */
import React from 'react';
import { ArrowCounterClockwise, Lasso, Minus, Plus, Sparkle } from '../../../icons';
import { haptic } from '../../../motion';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { BRUSH_RULER } from '../editorOptions';
import type { CutoutState } from './useCutout';

const ICON = 15;

/**
 * Every brush control lies in the sheet, nothing floats over the picture. "Kreis" draws
 * only a ring: "Motiv suchen" keeps the subject the phone finds inside it, "Ganze Fläche"
 * keeps everything inside.
 */
export function BrushTools({ cutout }: { cutout: CutoutState }): React.JSX.Element {
  const tool = cutout.brushTool;
  const canUndo = cutout.strokes.length > 0;
  return (
    <ToolRows>
      <ToolRow label="Werkzeug">
        <EditorButton
          label="Behalten"
          icon={(c) => <Plus size={ICON} color={c} weight="bold" />}
          selected={tool === 'keep'}
          onPress={() => cutout.setBrushTool('keep')}
        />
        <EditorButton
          label="Entfernen"
          icon={(c) => <Minus size={ICON} color={c} weight="bold" />}
          selected={tool === 'erase'}
          onPress={() => cutout.setBrushTool('erase')}
        />
        <EditorButton
          label="Kreis"
          icon={(c) => <Lasso size={ICON} color={c} weight="bold" />}
          selected={tool === 'lasso'}
          accessibilityLabel="Kreis: Rand malen, das Innere wird markiert"
          onPress={() => cutout.setBrushTool('lasso')}
        />
      </ToolRow>
      {tool === 'lasso' ? (
        <ToolRow label="Kreis">
          <EditorButton
            label="Motiv suchen"
            icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
            selected={cutout.lassoKind === 'subject'}
            onPress={() => cutout.setLassoKind('subject')}
          />
          <EditorButton
            label="Ganze Fläche"
            selected={cutout.lassoKind === 'area'}
            onPress={() => cutout.setLassoKind('area')}
          />
        </ToolRow>
      ) : (
        <ToolRow label="Größe">
          <ScrubRuler
            compact
            value={cutout.brushSize}
            min={BRUSH_RULER.min}
            max={BRUSH_RULER.max}
            step={BRUSH_RULER.step}
            stops={BRUSH_RULER.stops}
            resetValue={BRUSH_RULER.reset}
            onChange={cutout.setBrushSize}
            format={(v) => `${v} px`}
            accessibilityLabel="Pinselgröße"
          />
        </ToolRow>
      )}
      <ToolRow>
        <EditorButton
          label="Zurück"
          icon={(c) => <ArrowCounterClockwise size={ICON} color={c} weight="bold" />}
          disabled={!canUndo}
          onPress={() => {
            haptic('tick');
            cutout.undoStroke();
          }}
        />
      </ToolRow>
    </ToolRows>
  );
}
