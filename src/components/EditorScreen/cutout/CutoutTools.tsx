import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { CaretLeft, Eye, PaintBrush, Sticker } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { ScrubRuler, SegmentedTabs } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { toggledMethod } from './cutoutMath';
import { CutoutModeTiles, type CutoutToolKey } from './CutoutModeTiles';
import { BRUSH_RULER, CUTOUT_BACKDROP_RULER, CUTOUT_OUTLINE_RULER, PALETTE } from '../editorOptions';
import { RingIcon } from '../ToolIcons';
import type { CutoutState } from './useCutout';

interface CutoutToolsProps {
  cutout: CutoutState;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

type CutoutTab = 'brush' | 'backdrop' | 'outline';
type BackdropUse = 'check' | 'sticker';

const ICON = 15;
const COLOR_DOT = 24;
const SWATCHES = PALETTE.slice(0, 6);

/**
 * "Freistellen": two tools switched on and off on their own (Auto, Stift), then
 * sub-tabs for the brush size, the removed background (to check for leftovers in
 * the editor, or filled into the sticker) and the outline around the subject.
 */
export const CutoutTools: React.FC<CutoutToolsProps> = ({ cutout, recentColors, onRememberColor }) => {
  const { colors } = useTheme();
  const [tab, setTab] = useState<CutoutTab>('outline');
  const [colorOpen, setColorOpen] = useState(false);
  const [pending, setPending] = useState<CutoutToolKey | null>(null);
  const loading = cutout.status === 'loading';
  const shownTab: CutoutTab = tab === 'brush' && !cutout.brushing ? 'outline' : tab;

  const toggle = async (tool: CutoutToolKey) => {
    const next = toggledMethod(cutout.active ? cutout.method : null, tool);
    setPending(next ? tool : null);
    setColorOpen(false);
    await cutout.toggleTool(tool);
    setPending(null);
    if (tool === 'pen' && next !== null && next !== 'auto') setTab('brush');
  };

  const icon = (Glyph: typeof Eye) =>
    function TabIcon(on: boolean) {
      return <Glyph size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" />;
    };

  const colorButton = (hex: string | null, label: string) => (
    <PressableScale
      onPress={() => {
        setColorOpen(true);
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.chip, { backgroundColor: colors.segment }]}
    >
      <View
        style={[
          styles.colorDot,
          { backgroundColor: hex ?? colors.segment, borderColor: colors.segmentOn },
        ]}
      />
      <Text style={[styles.chipLabel, { color: colors.textPrimary }]}>Farbe</Text>
    </PressableScale>
  );

  const backChip = (label: string) => (
    <PressableScale
      onPress={() => {
        setColorOpen(false);
      }}
      accessibilityRole="button"
      accessibilityLabel="Zurück"
      style={[styles.chip, styles.back, { backgroundColor: colors.segment }]}
    >
      <CaretLeft size={14} color={colors.textPrimary} weight="bold" />
      <Text style={[styles.chipLabel, { color: colors.textPrimary }]}>{label}</Text>
    </PressableScale>
  );

  const percent = Math.round(cutout.backdropOpacity * 100);
  const pxLabel = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

  let body: React.ReactNode = null;
  if (loading) {
    body = (
      <View style={styles.statusRow}>
        <ActivityIndicator size="small" color={colors.accent} />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {pending === 'pen' ? 'Bild wird vorbereitet …' : 'Motiv wird erkannt …'}
        </Text>
      </View>
    );
  } else if (cutout.status === 'error' && cutout.error && !cutout.active) {
    body = <Text style={[styles.hint, { color: colors.danger }]}>{cutout.error}</Text>;
  } else if (!cutout.active) {
    body = (
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Entfernt den Hintergrund direkt auf dem Handy. Kostenlos, ohne Upload.
      </Text>
    );
  } else if (shownTab === 'brush') {
    body = (
      <ScrubRuler
        value={cutout.brushSize}
        min={BRUSH_RULER.min}
        max={BRUSH_RULER.max}
        step={BRUSH_RULER.step}
        stops={BRUSH_RULER.stops}
        resetValue={BRUSH_RULER.reset}
        onChange={cutout.setBrushSize}
        format={(v) => `${v} px`}
        caption="Pinsel"
        accessibilityLabel="Pinselgröße"
      />
    );
  } else if (shownTab === 'backdrop' && colorOpen) {
    body = (
      <ColorPanel
        id="cutout-backdrop"
        value={cutout.backdropTint}
        onSelect={cutout.setBackdropTint}
        allowNone={!cutout.backdropInSticker}
        swatches={SWATCHES.slice(0, 5)}
        size={26}
        recent={recentColors}
        onRemember={onRememberColor}
        leading={backChip(`${percent} %`)}
      />
    );
  } else if (shownTab === 'backdrop') {
    body = (
      <View style={styles.stack}>
        <SegmentedTabs<BackdropUse>
          height={36}
          options={[
            { value: 'check', label: 'Zum Prüfen', icon: icon(Eye) },
            { value: 'sticker', label: 'Im Sticker', icon: icon(Sticker) },
          ]}
          value={cutout.backdropInSticker ? 'sticker' : 'check'}
          onChange={(v) => {
            cutout.setBackdropInSticker(v === 'sticker');
          }}
        />
        <ScrubRuler
        value={percent}
        min={CUTOUT_BACKDROP_RULER.min}
        max={CUTOUT_BACKDROP_RULER.max}
        step={CUTOUT_BACKDROP_RULER.step}
        stops={CUTOUT_BACKDROP_RULER.stops}
        resetValue={CUTOUT_BACKDROP_RULER.reset}
        onChange={(v) => cutout.setBackdropOpacity(v / 100)}
        format={(v) => `${v} %`}
        caption={cutout.backdropInSticker ? 'Deckkraft' : 'sichtbar'}
        accessibilityLabel={
          cutout.backdropInSticker ? 'Deckkraft des Hintergrunds im Sticker' : 'Sichtbarkeit des entfernten Hintergrunds'
        }
        accessory={colorButton(cutout.backdropTint, 'Farbe des Hintergrunds')}
      />
      </View>
    );
  } else if (colorOpen) {
    body = (
      <ColorPanel
        id="cutout-outline"
        value={cutout.outlineColor}
        onSelect={(hex) => {
          if (!hex) return;
          cutout.setOutlineColor(hex);
          if (cutout.outlinePx <= 0) cutout.setOutlinePx(CUTOUT_OUTLINE_RULER.reset);
        }}
        swatches={SWATCHES}
        size={26}
        recent={recentColors}
        onRemember={onRememberColor}
        leading={backChip(pxLabel(cutout.outlinePx))}
      />
    );
  } else {
    body = (
      <ScrubRuler
        value={cutout.outlinePx}
        min={CUTOUT_OUTLINE_RULER.min}
        max={CUTOUT_OUTLINE_RULER.max}
        step={CUTOUT_OUTLINE_RULER.step}
        stops={CUTOUT_OUTLINE_RULER.stops}
        resetValue={CUTOUT_OUTLINE_RULER.reset}
        onChange={cutout.setOutlinePx}
        format={pxLabel}
        caption="Kontur"
        accessibilityLabel="Dicke der Kontur ums Motiv"
        accessory={colorButton(cutout.outlineColor, 'Farbe der Kontur')}
      />
    );
  }

  const tabs = [
    ...(cutout.brushing ? [{ value: 'brush' as const, label: 'Pinsel', icon: icon(PaintBrush) }] : []),
    { value: 'backdrop' as const, label: 'Hintergrund', icon: icon(Eye) },
    {
      value: 'outline' as const,
      label: 'Kontur',
      icon: (on: boolean) => <RingIcon size={ICON} color={on ? colors.accent : colors.textSecondary} />,
    },
  ];

  return (
    <View style={styles.stack}>
      <CutoutModeTiles method={cutout.active ? cutout.method : null} pending={pending} onToggle={toggle} />
      {cutout.active && !loading ? (
        <SegmentedTabs<CutoutTab>
          height={36}
          options={tabs}
          value={shownTab}
          onChange={(t) => {
            setColorOpen(false);
            setTab(t);
          }}
        />
      ) : null}
      {body}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
  chip: {
    height: 32,
    paddingLeft: Space.xs,
    paddingRight: Space.md,
    borderRadius: Radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  back: { paddingLeft: Space.sm, gap: Space.xs },
  colorDot: { width: COLOR_DOT, height: COLOR_DOT, borderRadius: Radii.pill, borderWidth: 2 },
  chipLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
