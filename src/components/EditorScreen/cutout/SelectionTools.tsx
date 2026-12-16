/**
 * "Freistellen → Auswahl": find the subject automatically and/or pick it with the pen, both
 * at any time. Pen = Pinsel or Kreis plus a small +/- switch (add to or take from the selection).
 */
import {
  ArrowCounterClockwise,
  Lasso,
  Minus,
  PaintBrush,
  Plus,
  Sparkle,
  Trash,
} from "../../../icons";
import { haptic } from "../../../motion";
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from "../../ui";
import { BRUSH_RULER } from "../editorOptions";
import { PeekButton } from "./PeekButton";
import type { CutoutState } from "./useCutout";

const ICON = 15;

interface SelectionToolsProps {
  cutout: CutoutState;
  /** Tool being prepared right now (ML or the empty picture loading). */
  pending: "auto" | "pen" | null;
  onToggleAuto: () => void;
  onPickPen: (kind: "brush" | "ring") => void;
}

export function SelectionTools({
  cutout,
  pending,
  onToggleAuto,
  onPickPen,
}: SelectionToolsProps) {
  const auto = cutout.method === "auto" || cutout.method === "adjust";
  const pen = cutout.method === "adjust" || cutout.method === "manual";
  const ring = pen && cutout.penKind === "ring";
  return (
    <ToolRows>
      <ToolRow label="Auto">
        <EditorButton
          label={pending === "auto" ? "Motiv wird erkannt …" : "Motiv erkennen"}
          role="switch"
          selected={auto}
          disabled={pending !== null}
          icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
          onPress={onToggleAuto}
        />
        {cutout.active ? <PeekButton onPeek={cutout.setShowOriginal} /> : null}
      </ToolRow>
      <ToolRow label="Stift">
        <EditorButton
          label="Pinsel"
          selected={pen && cutout.penKind === "brush"}
          disabled={pending !== null}
          icon={(c) => <PaintBrush size={ICON} color={c} weight="bold" />}
          onPress={() => onPickPen("brush")}
        />
        <EditorButton
          label="Kreis"
          selected={ring}
          disabled={pending !== null}
          accessibilityLabel="Kreis: Rand malen, das Innere wird hinzugefügt oder entfernt"
          icon={(c) => <Lasso size={ICON} color={c} weight="bold" />}
          onPress={() => onPickPen("ring")}
        />
        <EditorButton
          square
          role="switch"
          selected={!cutout.penAdd}
          accessibilityLabel={
            cutout.penAdd ? "Stift fügt hinzu" : "Stift entfernt"
          }
          icon={(c) =>
            cutout.penAdd ? (
              <Plus size={ICON} color={c} weight="bold" />
            ) : (
              <Minus size={ICON} color={c} weight="bold" />
            )
          }
          onPress={() => cutout.setPenAdd(!cutout.penAdd)}
        />
      </ToolRow>
      {ring ? (
        <ToolRow label="Innen">
          <EditorButton
            label="Motiv suchen"
            icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
            selected={cutout.lassoKind === "subject"}
            onPress={() => cutout.setLassoKind("subject")}
          />
          <EditorButton
            label="Ganze Fläche"
            selected={cutout.lassoKind === "area"}
            onPress={() => cutout.setLassoKind("area")}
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
          icon={(c) => (
            <ArrowCounterClockwise size={ICON} color={c} weight="bold" />
          )}
          disabled={cutout.strokes.length === 0}
          onPress={() => {
            haptic("tick");
            cutout.undoStroke();
          }}
        />
        <EditorButton
          label="Auswahl löschen"
          icon={(c) => <Trash size={ICON} color={c} weight="bold" />}
          disabled={!cutout.active}
          onPress={cutout.clearSelection}
        />
      </ToolRow>
    </ToolRows>
  );
}
