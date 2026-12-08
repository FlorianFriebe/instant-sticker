import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import { PaintBucket, Sparkle } from "../../../icons";
import { useTheme } from "../../../ThemeContext";
import { Control, Fonts, FontSize } from "../../../theme";
import {
  EditorButton,
  ScrubRuler,
  SegmentedTabs,
  ToolRow,
  ToolRows,
} from "../../ui";
import { ColorPanel } from "../color/ColorPanel";
import { BACKGROUND_SWATCHES, CUTOUT_OUTLINE_RULER } from "../editorOptions";
import { RingIcon } from "../ToolIcons";
import { PeekButton } from "./PeekButton";

type FrameTab = "background" | "outline";

interface FrameCutoutToolsProps {
  on: boolean;
  onToggle: (on: boolean) => void;
  outlinePx: number;
  onChangeOutline: (px: number) => void;
  outlineColor: string;
  onSelectOutlineColor: (hex: string) => void;
  /** Colour behind the subject in the sticker; null = transparent. */
  background: string | null;
  onSelectBackground: (hex: string | null) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  /** The preview frame is being cut out right now. */
  working: boolean;
  /** Why the preview frame could not be cut out, or null. */
  error: string | null;
  /** Held down: the canvas shows the frame before cutting out. */
  onPeek: (on: boolean) => void;
}

const ICON = 15;

/**
 * "Freistellen" for videos and GIFs: one switch, then "Hintergrund" (a colour of your own
 * or a suggestion behind the subject, or none) and "Kontur". The editor canvas shows one cut-out
 * frame right away; every frame is cut out on its own when the preview or the sticker is made.
 */
export const FrameCutoutTools: React.FC<FrameCutoutToolsProps> = ({
  on,
  onToggle,
  outlinePx,
  onChangeOutline,
  outlineColor,
  onSelectOutlineColor,
  background,
  onSelectBackground,
  recentColors,
  onRememberColor,
  working,
  error,
  onPeek,
}) => {
  const { colors } = useTheme();
  const [tab, setTab] = useState<FrameTab>("background");
  const tabIcon = (sel: boolean) => (
    <PaintBucket
      size={ICON}
      color={sel ? colors.accent : colors.textSecondary}
      weight="bold"
    />
  );
  const pxLabel = (v: number) => (v <= 0 ? "Aus" : `${v} px`);

  return (
    <View style={styles.stack}>
      <ToolRows>
        <ToolRow label="Motiv">
          <EditorButton
            role="switch"
            selected={on}
            label={on ? "Hintergrund wird entfernt" : "Hintergrund entfernen"}
            icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
            onPress={() => onToggle(!on)}
          />
          {on ? <PeekButton onPeek={onPeek} /> : null}
        </ToolRow>
      </ToolRows>

      {on ? (
        <SegmentedTabs<FrameTab>
          height={36}
          options={[
            { value: "background", label: "Hintergrund", icon: tabIcon },
            {
              value: "outline",
              label: "Kontur",
              icon: (sel: boolean) => (
                <RingIcon
                  size={ICON}
                  color={sel ? colors.accent : colors.textSecondary}
                />
              ),
            },
          ]}
          value={tab}
          onChange={setTab}
        />
      ) : null}

      {on && tab === "background" ? (
        <ToolRows>
          <ToolRow label="Farbe">
            <ColorPanel
              id="frame-cutout-background"
              value={background}
              onSelect={onSelectBackground}
              allowNone
              swatches={BACKGROUND_SWATCHES}
              size={Control.swatch}
              recent={recentColors}
              onRemember={onRememberColor}
            />
          </ToolRow>
        </ToolRows>
      ) : null}

      {on && tab === "outline" ? (
        <ToolRows>
          <ToolRow label="Dicke">
            <ScrubRuler
              compact
              value={outlinePx}
              min={CUTOUT_OUTLINE_RULER.min}
              max={CUTOUT_OUTLINE_RULER.max}
              step={CUTOUT_OUTLINE_RULER.step}
              stops={CUTOUT_OUTLINE_RULER.stops}
              resetValue={CUTOUT_OUTLINE_RULER.reset}
              onChange={onChangeOutline}
              format={pxLabel}
              accessibilityLabel="Dicke der Kontur ums Motiv"
            />
          </ToolRow>
          <ToolRow label="Farbe">
            <ColorPanel
              id="frame-cutout-outline"
              value={outlineColor}
              onSelect={(hex) => {
                if (!hex) return;
                onSelectOutlineColor(hex);
                if (outlinePx <= 0) onChangeOutline(CUTOUT_OUTLINE_RULER.reset);
              }}
              slots={7}
              size={Control.swatch}
              recent={recentColors}
              onRemember={onRememberColor}
            />
          </ToolRow>
        </ToolRows>
      ) : null}

      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {!on
          ? "Auf dem Handy, kostenlos, ohne Upload. Das Ergebnis siehst du gleich oben im Bild."
          : error
            ? error
            : working
              ? "Wird gerade im Bild oben entfernt …"
              : tab === "background"
                ? background
                  ? "Diese Farbe füllt den Hintergrund im Sticker."
                  : "Ohne Farbe bleibt der Hintergrund durchsichtig."
                : "Beim Speichern wird jedes Bild freigestellt."}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap + Control.gap },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    textAlign: "center",
  },
});
