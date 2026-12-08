/**
 * "Text → Text": every setting of the selected text on one page, row by row
 * (Schrift, Stil, Farbe, Form, Effekt). Text and outline colour sit side by side
 * and open their colour squares below; nothing hides behind sub-tabs.
 */
import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { useTheme } from "../../../ThemeContext";
import { Control, Fonts, FontSize } from "../../../theme";
import type { MemeTextStyle, TextAnim, TextShape } from "../../../types";
import {
  CircleDashed,
  Heartbeat,
  Prohibit,
  TextAlignLeft,
  WaveSine,
} from "../../../icons";
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from "../../ui";
import { Text } from "../../ui/Text";
import { ColorPanel } from "../color/ColorPanel";
import { FontRows } from "./FontRows";
import {
  PALETTE,
  TEXT_ANIMS,
  TEXT_OUTLINE_RULER,
  TEXT_SHAPES,
} from "../editorOptions";

/** Which colour drop button is open under "Farbe". */
export type TextColorOpen = "color" | "outline" | null;

interface TextToolsProps {
  /** Look of the selected text, or of the next new text when none is selected. */
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  open: TextColorOpen;
  onToggleOpen: (open: TextColorOpen) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  /** Photo: a moving text turns the sticker into an animated one (hint under "Effekt"). */
  stillSource: boolean;
}

const SWATCHES = PALETTE.slice(0, 7);
const EFFECT_ICON = 17;

export const TextTools: React.FC<TextToolsProps> = ({
  textStyle,
  onChangeTextStyle,
  open,
  onToggleOpen,
  recentColors,
  onRememberColor,
  stillSource,
}) => {
  const { colors } = useTheme();
  const shape = textStyle.shape ?? "none";
  const shapeName = TEXT_SHAPES.find((s) => s.value === shape)?.short ?? "";
  /** With a bubble or banner, "Text" colours either the letters or the shape. */
  const [onShape, setOnShape] = useState(false);
  const shapeTarget = shape !== "none" && onShape;
  const px = textStyle.outlinePx;
  const toggle = (which: Exclude<TextColorOpen, null>) =>
    onToggleOpen(open === which ? null : which);

  const panel = (value: string, onPick: (hex: string) => void, id: string) => (
    <ColorPanel
      id={id}
      value={value}
      onSelect={(hex) => {
        if (hex) onPick(hex);
      }}
      swatches={SWATCHES}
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
          swatch={
            shapeTarget ? (textStyle.shapeColor ?? "#FFFFFF") : textStyle.color
          }
          drop
          selected={open === "color"}
          accessibilityLabel="Textfarbe"
          onPress={() => toggle("color")}
        />
        <EditorButton
          label="Kontur"
          swatch={textStyle.outlineColor}
          value={px <= 0 ? "Aus" : `${px} px`}
          drop
          selected={open === "outline"}
          accessibilityLabel="Textkontur"
          onPress={() => toggle("outline")}
        />
      </ToolRow>

      {open === "color" && shape !== "none" ? (
        <ToolRow>
          <EditorButton
            label="Schrift"
            selected={!onShape}
            onPress={() => setOnShape(false)}
          />
          <EditorButton
            label={shapeName}
            selected={onShape}
            onPress={() => setOnShape(true)}
          />
        </ToolRow>
      ) : null}
      {open === "color" ? (
        <ToolRow>
          {panel(
            shapeTarget ? (textStyle.shapeColor ?? "#FFFFFF") : textStyle.color,
            (hex) =>
              onChangeTextStyle(
                shapeTarget ? { shapeColor: hex } : { color: hex },
              ),
            shapeTarget ? "text-shape-color" : "text-color",
          )}
        </ToolRow>
      ) : null}
      {open === "outline" ? (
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
              format={(v) => (v <= 0 ? "Aus" : `${v} px`)}
              accessibilityLabel="Dicke der Textkontur"
            />
          </ToolRow>
          <ToolRow>
            {panel(
              textStyle.outlineColor,
              // Picking a colour for a text without outline gives it the default one.
              (hex) =>
                onChangeTextStyle(
                  px > 0
                    ? { outlineColor: hex }
                    : {
                        outlineColor: hex,
                        outlinePx: TEXT_OUTLINE_RULER.reset,
                      },
                ),
              "outline-color",
            )}
          </ToolRow>
        </>
      ) : null}

      <ToolRow label="Form">
        {TEXT_SHAPES.map((s) => (
          <EditorButton
            key={s.value}
            label={s.short}
            selected={shape === s.value}
            accessibilityLabel={`Form ${s.label}`}
            onPress={() => {
              setOnShape(false);
              onChangeTextStyle({ ...s.look, shape: s.value as TextShape });
            }}
          />
        ))}
      </ToolRow>

      <ToolRow label="Effekt">
        {TEXT_ANIMS.map((a) => (
          <EditorButton
            key={a.value}
            stacked
            label={a.short}
            icon={(c) => <EffectIcon anim={a.value} color={c} />}
            selected={(textStyle.anim ?? "none") === a.value}
            accessibilityLabel={`Effekt ${a.label}`}
            onPress={() => onChangeTextStyle({ anim: a.value })}
          />
        ))}
      </ToolRow>
      {stillSource && (textStyle.anim ?? "none") !== "none" ? (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Mit Effekt wird der Sticker animiert und kommt in ein Pack für
          animierte Sticker.
        </Text>
      ) : null}
    </ToolRows>
  );
};

const styles = StyleSheet.create({
  hint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    textAlign: "center",
  },
});

/** Symbol of a text effect, shown above its short name. */
function EffectIcon({ anim, color }: { anim: TextAnim; color: string }) {
  const Glyph =
    anim === "fade"
      ? CircleDashed
      : anim === "wiggle"
        ? WaveSine
        : anim === "pulse"
          ? Heartbeat
          : anim === "words"
            ? TextAlignLeft
            : Prohibit;
  return <Glyph size={EFFECT_ICON} color={color} weight="bold" />;
}
