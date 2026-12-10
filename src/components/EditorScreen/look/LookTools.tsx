import React, { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Text } from "../../ui/Text";
import { ArrowCounterClockwise, CircleHalf, Drop, Sliders, Sun, SunHorizon } from "../../../icons";
import { PressableScale } from "../../../motion";
import { useTheme } from "../../../ThemeContext";
import { Control, Fonts, FontSize, Radii, Space } from "../../../theme";
import type { LookSettings } from "../../../types";
import { previewFilter } from "../../../look/lookMath";
import { EditorButton, ScrubRuler, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow } from "../../ui";
import { useStackedTabs, useToolCards } from "../../ui/controlSize";
import { SectionTitle } from "../../ui/SectionTitle";
import {
  LOOK_FILTERS,
  LOOK_RULER,
  LOOK_STRENGTH_RULER,
} from "../editorOptions";
import { ToolDial } from "../ToolDial";

export type LookTab = "filter" | "light";
type LightKey = "brightness" | "contrast" | "saturation";

interface LookToolsProps {
  look: LookSettings;
  onChange: (patch: Partial<LookSettings>) => void;
  tab: LookTab;
  onSelectTab: (tab: LookTab) => void;
  /** Small picture for the filter tiles (photo, or first video frame). */
  thumbUri: string | null;
}

const ICON = 15;
const DIAL_ICON = 22;
const THUMB = 40;

const LIGHT: { key: LightKey; label: string; caption: string }[] = [
  { key: "brightness", label: "Helligkeit", caption: "Helligkeit" },
  { key: "contrast", label: "Kontrast", caption: "Kontrast" },
  { key: "saturation", label: "Sättigung", caption: "Sättigung" },
];

const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");

/** "Look": filter tiles with their strength, or Helligkeit / Kontrast / Sättigung on a ruler. */
export const LookTools: React.FC<LookToolsProps> = ({
  look,
  onChange,
  tab,
  onSelectTab,
  thumbUri,
}) => {
  const { colors } = useTheme();
  const [light, setLight] = useState<LightKey>("brightness");
  const stacked = useStackedTabs();
  const cards = useToolCards();
  const icon = (Glyph: typeof Sun) =>
    function TabIcon(on: boolean) {
      return (
        <Glyph
          size={ICON}
          color={on ? colors.accent : colors.textSecondary}
          weight="bold"
        />
      );
    };

  const filterPart = (
        <>
          <View style={[styles.tiles, cards && styles.tilesGrid]}>
            {LOOK_FILTERS.map((f) => {
              const on = look.filter === f.value;
              return (
                <PressableScale
                  key={f.value}
                  onPress={() => onChange({ filter: f.value })}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter ${f.label}`}
                  accessibilityState={{ selected: on }}
                  style={[
                    styles.tile,
                    cards && styles.tileGrid,
                    { backgroundColor: on ? colors.controlOn : colors.control },
                  ]}
                >
                  {thumbUri ? (
                    <Image
                      source={{ uri: thumbUri }}
                      style={[
                        styles.thumb,
                        { filter: previewFilter({ ...look, filter: f.value }) },
                      ]}
                    />
                  ) : (
                    <View
                      style={[styles.thumb, { backgroundColor: colors.line }]}
                    />
                  )}
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tileLabel,
                      { color: on ? colors.controlOnText : colors.textPrimary },
                    ]}
                  >
                    {f.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
          <View
            style={look.filter === "none" ? styles.off : null}
            pointerEvents={look.filter === "none" ? "none" : "auto"}
          >
            <ToolRow label="Stärke">
              <ScrubRuler
                compact
                value={look.strength ?? LOOK_STRENGTH_RULER.reset}
                min={LOOK_STRENGTH_RULER.min}
                max={LOOK_STRENGTH_RULER.max}
                step={LOOK_STRENGTH_RULER.step}
                stops={LOOK_STRENGTH_RULER.stops}
                resetValue={LOOK_STRENGTH_RULER.reset}
                onChange={(v) => onChange({ strength: v })}
                format={(v) => `${v} %`}
                accessibilityLabel="Stärke des Filters"
              />
            </ToolRow>
          </View>
        </>
  );
  const lightPart = (
        <>
          <ToolDial<LightKey>
            items={LIGHT.map((l) => ({
              key: l.key,
              label: l.label,
              value: signed(look[l.key]),
              icon: (c: string) => {
                if (l.key === "brightness")
                  return (
                    <SunHorizon size={DIAL_ICON} color={c} weight="bold" />
                  );
                if (l.key === "contrast")
                  return (
                    <CircleHalf size={DIAL_ICON} color={c} weight="bold" />
                  );
                return <Drop size={DIAL_ICON} color={c} weight="bold" />;
              },
            }))}
            active={light}
            onSelect={setLight}
          />
          <ToolRow label={LIGHT.find((l) => l.key === light)?.caption}>
            <ScrubRuler
              compact
              value={look[light]}
              min={LOOK_RULER.min}
              max={LOOK_RULER.max}
              step={LOOK_RULER.step}
              stops={LOOK_RULER.stops}
              resetValue={LOOK_RULER.reset}
              onChange={(v) => onChange({ [light]: v })}
              format={signed}
              accessibilityLabel={
                LIGHT.find((l) => l.key === light)?.label ?? ""
              }
            />
          </ToolRow>
        </>
  );

  // Tablet: Filter and Licht as two cards; Licht shows all three rulers at once.
  if (cards) {
    const lightOn = LIGHT.some((l) => look[l.key] !== LOOK_RULER.reset);
    return (
      <ToolCardGrid>
        <ToolCard
          title="Filter"
          value={LOOK_FILTERS.find((f) => f.value === look.filter)?.label}
          icon={(c) => <Sliders size={ICON} color={c} weight="bold" />}
        >
          {filterPart}
        </ToolCard>
        <ToolCard title="Licht" icon={(c) => <Sun size={ICON} color={c} weight="bold" />}>
          {LIGHT.map((l) => (
            <ToolRow key={l.key} label={l.caption}>
              <ScrubRuler
                compact
                value={look[l.key]}
                min={LOOK_RULER.min}
                max={LOOK_RULER.max}
                step={LOOK_RULER.step}
                stops={LOOK_RULER.stops}
                resetValue={LOOK_RULER.reset}
                onChange={(v) => onChange({ [l.key]: v })}
                format={signed}
                accessibilityLabel={l.label}
              />
            </ToolRow>
          ))}
          <ToolRow>
            <EditorButton
              label="Licht zurücksetzen"
              disabled={!lightOn}
              icon={(c) => <ArrowCounterClockwise size={ICON} color={c} weight="bold" />}
              onPress={() =>
                onChange({ brightness: LOOK_RULER.reset, contrast: LOOK_RULER.reset, saturation: LOOK_RULER.reset })
              }
            />
          </ToolRow>
        </ToolCard>
      </ToolCardGrid>
    );
  }

  // Tablet side panel: Filter and Licht below each other, no switch.
  if (stacked) {
    return (
      <View style={styles.stack}>
        <SectionTitle>Filter</SectionTitle>
        {filterPart}
        <SectionTitle>Licht</SectionTitle>
        {lightPart}
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <SegmentedTabs<LookTab>
        height={36}
        options={[
          { value: "filter", label: "Filter", icon: icon(Sliders) },
          { value: "light", label: "Licht", icon: icon(Sun) },
        ]}
        value={tab}
        onChange={onSelectTab}
      />
      {tab === "filter" ? filterPart : lightPart}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap + Control.gap },
  tiles: { flexDirection: "row", gap: Control.gap },
  tilesGrid: { flexWrap: "wrap" },
  tile: {
    flex: 1,
    alignItems: "center",
    gap: Space.xs,
    paddingVertical: Space.sm,
    borderRadius: Radii.control,
  },
  /** Three tiles a row (3 × 2) in the tablet card. */
  tileGrid: { flex: 0, flexBasis: "30%", flexGrow: 1 },
  thumb: { width: THUMB, height: THUMB, borderRadius: Radii.swatch },
  off: { opacity: 0.4 },
  tileLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.tiny },
});
