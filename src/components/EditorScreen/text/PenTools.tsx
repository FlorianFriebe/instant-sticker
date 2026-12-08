/** "Text → Stift": draw lines on the sticker; thickness, colour and taking lines back, row by row. */
import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../../ThemeContext";
import { ArrowCounterClockwise, Trash } from "../../../icons";
import { Control, Radii } from "../../../theme";
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from "../../ui";
import { ColorPanel } from "../color/ColorPanel";
import { PALETTE, PEN_RULER } from "../editorOptions";

interface PenToolsProps {
  penColor: string;
  onSelectPenColor: (hex: string) => void;
  penSize: number;
  onChangePenSize: (size: number) => void;
  strokeCount: number;
  onRemoveLast: () => void;
  onClear: () => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const ICON = 15;
/** Fewer squares than on a row of its own, so the last own colours still fit beside the label. */
const SWATCHES = PALETTE.slice(0, 5);

export const PenTools: React.FC<PenToolsProps> = ({
  penColor,
  onSelectPenColor,
  penSize,
  onChangePenSize,
  strokeCount,
  onRemoveLast,
  onClear,
  recentColors,
  onRememberColor,
}) => (
  <ToolRows>
    <ToolRow label="Dicke">
      <ScrubRuler
        compact
        value={penSize}
        min={PEN_RULER.min}
        max={PEN_RULER.max}
        step={PEN_RULER.step}
        stops={PEN_RULER.stops}
        resetValue={PEN_RULER.reset}
        onChange={onChangePenSize}
        format={(v) => `${v} px`}
        accessibilityLabel="Stiftdicke"
        valueView={(v) => <PenDot size={v} color={penColor} />}
      />
    </ToolRow>
    <ToolRow label="Farbe">
      <ColorPanel
        id="paint-pen"
        value={penColor}
        onSelect={(hex) => {
          if (hex) onSelectPenColor(hex);
        }}
        swatches={SWATCHES}
        size={Control.swatch}
        recent={recentColors}
        onRemember={onRememberColor}
        recentCount={2}
      />
    </ToolRow>
    <ToolRow label="Zurück">
      <EditorButton
        label="Letzte Linie"
        icon={(c) => (
          <ArrowCounterClockwise size={ICON} color={c} weight="bold" />
        )}
        disabled={strokeCount === 0}
        onPress={onRemoveLast}
      />
      <EditorButton
        label="Alle"
        icon={(c) => <Trash size={ICON} color={c} weight="bold" />}
        disabled={strokeCount === 0}
        accessibilityLabel="Alle Linien löschen"
        onPress={onClear}
      />
    </ToolRow>
  </ToolRows>
);

/** The pen tip as it will draw: a dot of the line's thickness (capped to the row) in its colour. */
function PenDot({ size, color }: { size: number; color: string }) {
  const { colors } = useTheme();
  const d = Math.max(2, Math.min(size, Control.height - 4));
  return (
    <View
      style={[
        styles.dot,
        {
          width: d,
          height: d,
          backgroundColor: color,
          borderColor: colors.handle,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: { borderRadius: Radii.pill, borderWidth: StyleSheet.hairlineWidth },
});
