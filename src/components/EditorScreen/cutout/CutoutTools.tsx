/**
 * "Freistellen" for photos: two sub-tabs. "Auswahl" finds the subject automatically and/or picks
 * it with the pen (always both possible), "Rand" sets outline, smoothness, background and the scissor.
 */
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Selection } from "../../../icons";
import { useTheme } from "../../../ThemeContext";
import { Control, Fonts, FontSize, Space } from "../../../theme";
import { SegmentedTabs, ToolCard, ToolCardGrid } from "../../ui";
import { useToolCards } from "../../ui/controlSize";
import { Text } from "../../ui/Text";
import { RingIcon } from "../ToolIcons";
import { toggledMethod } from "./cutoutMath";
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
  const { active, preparePreview } = cutout;
  useEffect(() => {
    if (!active) preparePreview();
  }, [active, preparePreview]);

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

  let status: React.ReactNode = null;
  if (loading) {
    status = (
      <View style={styles.statusRow}>
        <ActivityIndicator size="small" color={colors.accent} />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {pending === "pen"
            ? "Bild wird vorbereitet …"
            : "Motiv wird erkannt …"}
        </Text>
      </View>
    );
  } else if (cutout.status === "error" && cutout.error) {
    status = (
      <Text style={[styles.hint, { color: colors.danger }]}>
        {cutout.error}
      </Text>
    );
  } else if (!cutout.active && (tab === "edge" || cards)) {
    status = (
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Erst unter „Auswahl“ das Motiv wählen.
      </Text>
    );
  }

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
  ) : null;

  // Tablet: Auswahl and Rand as two cards side by side.
  if (cards) {
    const busyOrError = loading || cutout.status === "error";
    return (
      <ToolCardGrid>
        <ToolCard title="Auswahl" icon={(c) => <Selection size={ICON} color={c} weight="bold" />}>
          {selection}
          {busyOrError ? status : null}
        </ToolCard>
        <ToolCard title="Rand" icon={(c) => <RingIcon size={ICON} color={c} />}>
          {edge ?? (busyOrError ? null : status)}
        </ToolCard>
      </ToolCardGrid>
    );
  }

  return (
    <View style={styles.stack}>
      <SegmentedTabs<CutoutTab>
        height={36}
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
      {status}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap + Control.gap },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Space.sm,
  },
  hint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    textAlign: "center",
  },
});
