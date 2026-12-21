/**
 * "Freistellen" for photos: two sub-tabs. "Auswahl" finds the subject automatically and/or picks
 * it with the pen (always both possible), "Rand" sets outline, smoothness, background and the scissor.
 */
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Selection } from "../../../icons";
import { useTheme } from "../../../ThemeContext";
import { Control, ToolGrid } from "../../../theme";
import { SegmentedTabs, ToolCard, ToolCardGrid } from "../../ui";
import { useToolCards } from "../../ui/controlSize";
import { RingIcon } from "../ToolIcons";
import { toggledMethod } from "./cutoutMath";
import { CutoutPrompt } from "./CutoutPrompt";
import { EdgeTools } from "./EdgeTools";
import { SelectionTools } from "./SelectionTools";
import type { CutoutState, PenKind } from "./useCutout";

interface CutoutToolsProps {
  cutout: CutoutState;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

type CutoutTab = "select" | "edge";

const ICON = 15;

export const CutoutTools: React.FC<CutoutToolsProps> = ({
  cutout,
  recentColors,
  onRememberColor,
}) => {
  const { colors } = useTheme();
  const [tab, setTab] = useState<CutoutTab>("select");
  const cards = useToolCards();
  const [pending, setPending] = useState<"auto" | "pen" | null>(null);
  const loading = cutout.status === "loading";

  // Find the subject quietly while the tab is open, so "Motiv erkennen" is quick.
  const { active, preparePreview, setShowOriginal } = cutout;
  useEffect(() => {
    if (!active) preparePreview();
  }, [active, preparePreview]);

  useEffect(() => {
    if (!active || (!cards && tab !== "select")) setShowOriginal(false);
  }, [active, cards, tab, setShowOriginal]);

  useEffect(() => () => setShowOriginal(false), [setShowOriginal]);

  const toggleAuto = async () => {
    const next = toggledMethod(cutout.active ? cutout.method : null, "auto");
    setPending(next ? "auto" : null);
    await cutout.toggleTool("auto");
    setPending(null);
  };
  const pickPen = async (kind: PenKind) => {
    setPending("pen");
    await cutout.pickPen(kind);
    setPending(null);
  };

  const selection = (
    <SelectionTools
      cutout={cutout}
      pending={pending}
      onToggleAuto={() => void toggleAuto()}
      onPickPen={(k) => void pickPen(k)}
    />
  );
  const edge = cutout.active ? (
    <EdgeTools cutout={cutout} recentColors={recentColors} onRememberColor={onRememberColor} />
  ) : <CutoutPrompt busy={loading} onRecognize={() => void toggleAuto()} />;

  // Tablet: Auswahl and Rand as two cards side by side.
  if (cards) {
    return (
      <ToolCardGrid>
        <ToolCard title="Auswahl" icon={(c) => <Selection size={ICON} color={c} weight="bold" />}>
          {selection}
        </ToolCard>
        <ToolCard title="Rand" icon={(c) => <RingIcon size={ICON} color={c} />}>
          {edge}
        </ToolCard>
      </ToolCardGrid>
    );
  }

  return (
    <View style={{ gap: Control.rowGap }}>
      <SegmentedTabs<CutoutTab>
        shape="control"
        height={ToolGrid.headHeight}
        options={[
          {
            value: "select",
            label: "Auswahl",
            icon: (on: boolean) => (
              <Selection
                size={ICON}
                color={on ? colors.accent : colors.textSecondary}
                weight="bold"
              />
            ),
          },
          {
            value: "edge",
            label: "Rand",
            icon: (on: boolean) => (
              <RingIcon
                size={ICON}
                color={on ? colors.accent : colors.textSecondary}
              />
            ),
          },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "select" ? selection : edge}
    </View>
  );
};
