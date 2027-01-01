/**
 * "Freistellen" for videos and GIFs, built like the photo tab: "Motiv" cuts the subject out with one
 * button (afterwards: bring the background back, "Vorher" to peek), "Rand" sets outline, its colour and the colour
 * behind the subject (first square = transparent). The canvas shows one cut-out frame right away;
 * every frame is cut out on its own when the preview or the sticker is made. Pen tools stay photo-only.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowCounterClockwise, Eye, Sparkle } from '../../../icons';
import { Control, ToolGrid } from '../../../theme';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { ColorPanel } from '../color/ColorPanel';
import { CUTOUT_OUTLINE_RULER } from '../editorOptions';
import type { FrameCutoutOptions } from '../../../types';
import { CutoutPrompt } from './CutoutPrompt';
import { CutoutTabs, type CutoutTab } from './CutoutTabs';
import { PeekButton } from './PeekButton';

interface FrameCutoutToolsProps {
  on: boolean;
  onToggle: (on: boolean) => void;
  options: FrameCutoutOptions;
  onOptions: (patch: Partial<FrameCutoutOptions>) => void;
  onPreview: () => void;
  ready: boolean;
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
  /** Held down: the canvas shows the frame before cutting out. */
  onPeek: (on: boolean) => void;
}

const ICON = 15;

export const FrameCutoutTools: React.FC<FrameCutoutToolsProps> = ({
  on,
  onToggle,
  options,
  onOptions,
  onPreview,
  ready,
  outlinePx,
  onChangeOutline,
  outlineColor,
  onSelectOutlineColor,
  background,
  onSelectBackground,
  recentColors,
  onRememberColor,
  working,
  onPeek,
}) => {
  const [tab, setTab] = useState<CutoutTab>('subject');
  const cards = useToolCards();
  const pxLabel = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

  useEffect(() => {
    if (!on || !ready || (!cards && tab !== 'subject')) onPeek(false);
  }, [on, ready, cards, tab, onPeek]);

  useEffect(() => () => onPeek(false), [onPeek]);

  const selection = (
    <ToolRows>
      <ToolRow label="Motiv">
        <EditorButton
          label={working ? 'Motiv wird gesucht …' : on ? 'Hintergrund zurückholen' : 'Motiv ausschneiden'}
          icon={(c) =>
            on ? (
              <ArrowCounterClockwise size={ICON} color={c} weight="bold" />
            ) : (
              <Sparkle size={ICON} color={c} weight="bold" />
            )
          }
          accent={!on}
          onPress={() => onToggle(!on)}
        />
        {ready ? <PeekButton onPeek={onPeek} /> : null}
      </ToolRow>
      <ToolRow label="Genau">
        <EditorButton label="Schnell" selected={options.accuracy === 'fast'} onPress={() => onOptions({ accuracy: 'fast' })} />
        <EditorButton label="Genau" selected={options.accuracy === 'precise'} onPress={() => onOptions({ accuracy: 'precise' })} />
      </ToolRow>
      <ToolRow label="Bereich">
        <EditorButton label="Nur Zuschnitt" selected={options.area === 'crop'} onPress={() => onOptions({ area: 'crop' })} />
        <EditorButton label="Ganzes Bild" selected={options.area === 'full'} onPress={() => onOptions({ area: 'full' })} />
      </ToolRow>
      <ToolRow label="Prüfen" grid>
        <EditorButton label="Vorschau ansehen" disabled={!on || working}
          icon={(c) => <Eye size={ICON} color={c} weight="bold" />} onPress={onPreview} />
      </ToolRow>
    </ToolRows>
  );
  const edge = ready ? (
    <View style={[styles.edge, cards && styles.wideEdge]}>
      <ToolRows rowUnits={3}>
        <ToolRow label="Kontur">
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
        <ToolRow label="Farbe" grid>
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
        <ToolRow label="Grund" grid>
          <ColorPanel
            id="frame-cutout-background"
            value={background}
            onSelect={onSelectBackground}
            allowNone
            none="transparent"
            slots={6}
            size={Control.swatch}
            recent={recentColors}
            onRemember={onRememberColor}
          />
        </ToolRow>
      </ToolRows>
    </View>
  ) : <CutoutPrompt busy={working} onCut={() => onToggle(true)} />;

  return <CutoutTabs tab={tab} onTab={setTab} subject={selection} edge={edge} />;
};

const styles = StyleSheet.create({
  edge: { minHeight: ToolGrid.bodyHeight },
  wideEdge: { flex: 1 },
});
