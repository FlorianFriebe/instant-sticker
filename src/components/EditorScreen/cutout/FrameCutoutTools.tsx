/**
 * "Freistellen" for videos and GIFs, built like the photo tab: "Auswahl" switches automatic
 * subject detection on (with "Vorher" to peek), "Rand" sets outline, its colour and the colour
 * behind the subject (first square = transparent). The canvas shows one cut-out frame right away;
 * every frame is cut out on its own when the preview or the sticker is made. Pen tools stay photo-only.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Eye, Selection, Sparkle } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, ToolGrid } from '../../../theme';
import { EditorButton, ScrubRuler, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow, ToolRows } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { ColorPanel } from '../color/ColorPanel';
import { CUTOUT_OUTLINE_RULER } from '../editorOptions';
import { RingIcon } from '../ToolIcons';
import type { FrameCutoutOptions } from '../../../types';
import { CutoutPrompt } from './CutoutPrompt';
import { PeekButton } from './PeekButton';

type FrameTab = 'select' | 'edge';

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
  const { colors } = useTheme();
  const [tab, setTab] = useState<FrameTab>('select');
  const cards = useToolCards();
  const pxLabel = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

  useEffect(() => {
    if (!on || !ready || (!cards && tab !== 'select')) onPeek(false);
  }, [on, ready, cards, tab, onPeek]);

  useEffect(() => () => onPeek(false), [onPeek]);

  const selection = (
    <ToolRows>
      <ToolRow label="Auto">
        <EditorButton
          role="switch"
          selected={on}
          label={working ? 'Motiv wird erkannt …' : 'Motiv erkennen'}
          icon={(c) => <Sparkle size={ICON} color={c} weight="fill" />}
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
          icon={(c) => <Eye size={ICON} color={c} />} onPress={onPreview} />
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
  ) : <CutoutPrompt busy={working} onRecognize={() => onToggle(true)} />;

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
    <View style={styles.stack}>
      <SegmentedTabs<FrameTab>
        shape="control"
        height={ToolGrid.headHeight}
        options={[
          {
            value: 'select',
            label: 'Auswahl',
            icon: (sel: boolean) => <Selection size={ICON} color={sel ? colors.accent : colors.textSecondary} weight="bold" />,
          },
          {
            value: 'edge',
            label: 'Rand',
            icon: (sel: boolean) => <RingIcon size={ICON} color={sel ? colors.accent : colors.textSecondary} />,
          },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'select' ? selection : edge}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  edge: { minHeight: ToolGrid.bodyHeight },
  wideEdge: { flex: 1 },
});
