import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { Eye, PaintBrush, Sticker } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Space } from '../../../theme';
import { EditorButton, ScrubRuler, SegmentedTabs, ToolRow, ToolRows } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { toggledMethod } from './cutoutMath';
import { CutoutModeTiles, type CutoutToolKey } from './CutoutModeTiles';
import { BrushTools } from './BrushTools';
import { CutoutPreviewTiles } from './CutoutPreviewTiles';
import { CUTOUT_BACKDROP_RULER, CUTOUT_OUTLINE_RULER, PALETTE } from '../editorOptions';
import { RingIcon } from '../ToolIcons';
import type { CutoutPreset, CutoutState } from './useCutout';

interface CutoutToolsProps {
  cutout: CutoutState;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

type CutoutTab = 'brush' | 'backdrop' | 'outline';

const ICON = 15;
const SWATCHES = PALETTE.slice(0, 6);

/**
 * "Freistellen": two tools switched on and off on their own (Auto, Stift), then
 * sub-tabs for the brush size, the removed background (to check for leftovers in
 * the editor, or filled into the sticker) and the outline around the subject.
 */
export const CutoutTools: React.FC<CutoutToolsProps> = ({ cutout, recentColors, onRememberColor }) => {
  const { colors } = useTheme();
  const [tab, setTab] = useState<CutoutTab>('outline');
  const [pending, setPending] = useState<CutoutToolKey | null>(null);
  const loading = cutout.status === 'loading';
  const shownTab: CutoutTab = tab === 'brush' && !cutout.brushing ? 'outline' : tab;

  const toggle = async (tool: CutoutToolKey) => {
    const next = toggledMethod(cutout.active ? cutout.method : null, tool);
    setPending(next ? tool : null);
    await cutout.toggleTool(tool);
    setPending(null);
    if (tool === 'pen' && next !== null && next !== 'auto') setTab('brush');
  };

  // Find the subject quietly while the tab is open, for the preview tiles.
  const { active, preparePreview } = cutout;
  useEffect(() => {
    if (!active) preparePreview();
  }, [active, preparePreview]);

  const pick = async (preset: CutoutPreset) => {
    setPending('auto');
    await cutout.applyPreset(preset);
    setPending(null);
    setTab('outline');
  };

  const icon = (Glyph: typeof Eye) =>
    function TabIcon(on: boolean) {
      return <Glyph size={ICON} color={on ? colors.accent : colors.textSecondary} weight="bold" />;
    };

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
      <>
        <CutoutPreviewTiles
          sourceUri={cutout.sourceUri}
          previewUri={cutout.previewUri}
          onPick={(preset) => void pick(preset)}
        />
        <Text style={[styles.hint, { color: colors.textSecondary }]}>Auf dem Handy, kostenlos, ohne Upload.</Text>
      </>
    );
  } else if (shownTab === 'brush') {
    body = <BrushTools cutout={cutout} />;
  } else if (shownTab === 'backdrop') {
    body = (
      <ToolRows>
        <ToolRow label="Zeigen">
          <EditorButton
            label="Zum Prüfen"
            icon={(c) => <Eye size={ICON} color={c} weight="bold" />}
            selected={!cutout.backdropInSticker}
            onPress={() => cutout.setBackdropInSticker(false)}
          />
          <EditorButton
            label="Im Sticker"
            icon={(c) => <Sticker size={ICON} color={c} weight="bold" />}
            selected={cutout.backdropInSticker}
            onPress={() => cutout.setBackdropInSticker(true)}
          />
        </ToolRow>
        <ToolRow label={cutout.backdropInSticker ? 'Deckkraft' : 'Sichtbar'}>
          <ScrubRuler
            compact
            value={percent}
            min={CUTOUT_BACKDROP_RULER.min}
            max={CUTOUT_BACKDROP_RULER.max}
            step={CUTOUT_BACKDROP_RULER.step}
            stops={CUTOUT_BACKDROP_RULER.stops}
            resetValue={CUTOUT_BACKDROP_RULER.reset}
            onChange={(v) => cutout.setBackdropOpacity(v / 100)}
            format={(v) => `${v} %`}
            accessibilityLabel={
              cutout.backdropInSticker ? 'Deckkraft des Hintergrunds im Sticker' : 'Sichtbarkeit des entfernten Hintergrunds'
            }
          />
        </ToolRow>
        <ToolRow label="Farbe">
          <ColorPanel
            id="cutout-backdrop"
            value={cutout.backdropTint}
            onSelect={cutout.setBackdropTint}
            allowNone={!cutout.backdropInSticker}
            swatches={SWATCHES.slice(0, 5)}
            size={Control.swatch}
            recent={recentColors}
            onRemember={onRememberColor}
            recentCount={cutout.backdropInSticker ? 2 : 1}
          />
        </ToolRow>
      </ToolRows>
    );
  } else {
    body = (
      <ToolRows>
        <ToolRow label="Dicke">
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
        </ToolRow>
        <ToolRow label="Farbe">
          <ColorPanel
            id="cutout-outline"
            value={cutout.outlineColor}
            onSelect={(hex) => {
              if (!hex) return;
              cutout.setOutlineColor(hex);
              if (cutout.outlinePx <= 0) cutout.setOutlinePx(CUTOUT_OUTLINE_RULER.reset);
            }}
            swatches={SWATCHES.slice(0, 6)}
            size={Control.swatch}
            recent={recentColors}
            onRemember={onRememberColor}
            recentCount={2}
          />
        </ToolRow>
      </ToolRows>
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
      <CutoutModeTiles
        method={cutout.active ? cutout.method : null}
        pending={pending}
        onToggle={toggle}
        onPeek={cutout.active ? cutout.setShowOriginal : null}
      />
      {cutout.active && !loading ? (
        <SegmentedTabs<CutoutTab>
          height={36}
          options={tabs}
          value={shownTab}
          onChange={setTab}
        />
      ) : null}
      {body}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap + Control.gap },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
