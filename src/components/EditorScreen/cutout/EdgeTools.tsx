/**
 * "Freistellen → Rand": outline around the subject, how smooth the cut edge is, the colour
 * behind the subject (first square = transparent) and the scissor: the outline stops at the
 * picture's edge (default) or also runs along it.
 */
import { IconSwap } from "../../../motion";
import { Control } from "../../../theme";
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from "../../ui";
import { ColorPanel } from "../color/ColorPanel";
import { CUTOUT_OUTLINE_RULER, CUTOUT_SMOOTH_RULER } from "../editorOptions";
import { ScissorIcon } from "../ToolIcons";
import type { CutoutState } from "./useCutout";

const ICON = 15;

interface EdgeToolsProps {
  cutout: CutoutState;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

export function EdgeTools({
  cutout,
  recentColors,
  onRememberColor,
}: EdgeToolsProps) {
  const pxLabel = (v: number) => (v <= 0 ? "Aus" : `${v} px`);
  return (
    <ToolRows>
      <ToolRow label="Kontur">
        <ScrubRuler
          compact
          value={cutout.outlinePx}
          min={CUTOUT_OUTLINE_RULER.min}
          max={CUTOUT_OUTLINE_RULER.max}
          step={CUTOUT_OUTLINE_RULER.step}
          stops={CUTOUT_OUTLINE_RULER.stops}
          resetValue={CUTOUT_OUTLINE_RULER.reset}
          onChange={cutout.setOutlinePx}
          format={pxLabel}
          accessibilityLabel="Dicke der Kontur ums Motiv"
        />
        <EditorButton
          square
          role="switch"
          selected={cutout.clipAtEdge}
          accessibilityLabel={
            cutout.clipAtEdge ? "An der Bildkante" : "Kontur auch am Bildrand"
          }
          icon={(c) => (
            <IconSwap iconKey={cutout.clipAtEdge} effect="pop">
              <ScissorIcon size={ICON} color={c} crossed={!cutout.clipAtEdge} />
            </IconSwap>
          )}
          onPress={() => cutout.setClipAtEdge(!cutout.clipAtEdge)}
        />
      </ToolRow>
      <ToolRow label="Farbe" grid>
        <ColorPanel
          id="cutout-outline"
          value={cutout.outlineColor}
          onSelect={(hex) => {
            if (!hex) return;
            cutout.setOutlineColor(hex);
            if (cutout.outlinePx <= 0)
              cutout.setOutlinePx(CUTOUT_OUTLINE_RULER.reset);
          }}
          slots={7}
          size={Control.swatch}
          recent={recentColors}
          onRemember={onRememberColor}
        />
      </ToolRow>
      <ToolRow label="Glätte">
        <ScrubRuler
          compact
          value={cutout.smooth}
          min={CUTOUT_SMOOTH_RULER.min}
          max={CUTOUT_SMOOTH_RULER.max}
          step={CUTOUT_SMOOTH_RULER.step}
          stops={CUTOUT_SMOOTH_RULER.stops}
          resetValue={CUTOUT_SMOOTH_RULER.reset}
          onChange={cutout.setSmooth}
          format={(v) => `${v} %`}
          accessibilityLabel="Glätte der Schnittkante"
        />
      </ToolRow>
      <ToolRow label="Grund" grid>
        <ColorPanel
          id="cutout-backdrop"
          value={cutout.backdropInSticker ? cutout.backdropTint : null}
          onSelect={cutout.setBackground}
          allowNone
          none="transparent"
          slots={6}
          size={Control.swatch}
          recent={recentColors}
          onRemember={onRememberColor}
        />
      </ToolRow>
    </ToolRows>
  );
}
