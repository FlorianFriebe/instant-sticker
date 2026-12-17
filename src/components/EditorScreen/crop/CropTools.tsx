import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowClockwise, Crop } from '../../../icons';
import { Control, CropDial } from '../../../theme';
import type { AspectLock, NormalizedCrop, UnlockedCropMode } from '../../../types';
import { ScrubRuler, ToolCard, ToolCardGrid, ToolRow, ToolRows } from '../../ui';
import { useSidePanel, useToolCards } from '../../ui/controlSize';
import { ColorPanel } from '../color/ColorPanel';
import { BORDER_RULER } from '../editorOptions';
import { CornerTools } from './CornerTools';
import { formatNumber } from './editorFormat';
import { FormatTiles } from './FormatTiles';
import { ToolDial, type DialItem } from '../ToolDial';
import { CornerIcon, RingIcon } from '../ToolIcons';
import { orientationLabel, withAngle, type Orientation } from './orientMath';
import { TurnTools, type TiltControl } from './TurnTools';

export type CropTool = 'format' | 'turn' | 'corner' | 'border';

interface CropToolsProps {
  tool: CropTool;
  onSelectTool: (tool: CropTool) => void;
  aspectLock: AspectLock;
  unlockedCropMode: UnlockedCropMode;
  customAspect: { w: number; h: number };
  onChangeCustomAspect: (next: { w: number; h: number }) => void;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  onApplyPreset: (preset: NormalizedCrop, selected: UnlockedCropMode) => void;
  cornerRadiusRatio: number;
  onChangeCorner: (ratio: number) => void;
  /** "Eigene" rounding (%), see useCornerOwn. */
  cornerOwn: number;
  onFollowCornerOwn: (percent: number) => void;
  onSaveCornerOwn: (percent: number) => void;
  borderWidthPx: number;
  onChangeBorderWidth: (px: number) => void;
  borderColor: string;
  onSelectBorderColor: (hex: string) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  /** "Drehen" (photos only); null hides the tool. */
  turn: {
    orientation: Orientation;
    busy: boolean;
    onTurn: () => void;
    onMirror: () => void;
    tilt: TiltControl;
  } | null;
}

const FULL_PRESET: NormalizedCrop = { x: 0, y: 0, width: 1, height: 1 };
/** Icon in a tablet card's title. */
const CARD_ICON = 20;

const percent = (ratio: number) => `${formatNumber(ratio * 100)} %`;
const px = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

/**
 * "Zuschnitt": a dial of tools (Format, Drehen for photos, Rundung, Kontur), each
 * showing its value, with the active tool's controls below. "Kontur" holds both the
 * thickness and the colour, like the outlines in Text and Freistellen.
 */
export const CropTools: React.FC<CropToolsProps> = (p) => {
  const cards = useToolCards();
  // Upright the cards stand in two columns: room for fewer colour fields beside the pipette.
  const sidePanel = useSidePanel();
  const narrowCard = cards && !sidePanel;
  // Upright phone (Z2, #273): the icons grow with the dial's circles.
  const iconSize = cards ? CARD_ICON : CropDial.icon;
  const formatValue = p.aspectLock === 'free' ? { auto: 'Auto', full: 'Voll', free: 'Frei' }[p.unlockedCropMode] : p.aspectLock;
  const items: DialItem<CropTool>[] = [
    { key: 'format', label: 'Zuschnitt', value: formatValue, icon: (c) => <Crop size={iconSize} color={c} weight="bold" /> },
    ...(p.turn
      ? [
          {
            key: 'turn' as const,
            label: 'Drehen',
            value: orientationLabel(withAngle(p.turn.orientation, p.turn.tilt.angle)),
            icon: (c: string) => <ArrowClockwise size={iconSize} color={c} weight="bold" />,
          },
        ]
      : []),
    { key: 'corner', label: 'Rundung', value: percent(p.cornerRadiusRatio), icon: (c) => <CornerIcon size={iconSize} color={c} /> },
    { key: 'border', label: 'Kontur', value: px(p.borderWidthPx), icon: (c) => <RingIcon size={iconSize} color={c} /> },
  ];

  const parts: Record<CropTool, React.ReactNode> = {
    format: (
      <FormatTiles
        aspectLock={p.aspectLock}
        unlockedCropMode={p.unlockedCropMode}
        customAspect={p.customAspect}
        onChangeCustomAspect={p.onChangeCustomAspect}
        onSelectAspect={p.onSelectAspect}
        onAutoCrop={p.onAutoCrop}
        onFull={() => p.onApplyPreset(FULL_PRESET, 'full')}
      />
    ),
    turn: p.turn ? (
      <TurnTools busy={p.turn.busy} onTurn={p.turn.onTurn} onMirror={p.turn.onMirror} tilt={p.turn.tilt} />
    ) : null,
    corner: (
      <CornerTools
        percent={Math.round(p.cornerRadiusRatio * 1000) / 10}
        onChange={(v) => p.onChangeCorner(v / 100)}
        own={p.cornerOwn}
        onFollowOwn={p.onFollowCornerOwn}
        onSaveOwn={p.onSaveCornerOwn}
      />
    ),
    border: (
      <ToolRows>
        <ToolRow label="Dicke">
          <ScrubRuler
            compact
            value={p.borderWidthPx}
            min={BORDER_RULER.min}
            max={BORDER_RULER.max}
            step={BORDER_RULER.step}
            stops={BORDER_RULER.stops}
            resetValue={BORDER_RULER.onDefault}
            onChange={p.onChangeBorderWidth}
            format={(v) => `${v} px`}
            accessibilityLabel="Dicke der Kontur"
          />
        </ToolRow>
        <ToolRow label="Farbe">
          <ColorPanel
            id="border"
            value={p.borderColor}
            onSelect={(hex) => {
              if (!hex) return;
              p.onSelectBorderColor(hex);
              if (p.borderWidthPx <= 0) p.onChangeBorderWidth(BORDER_RULER.onDefault);
            }}
            slots={narrowCard ? 5 : 7}
            size={Control.swatch}
            recent={p.recentColors}
            onRemember={p.onRememberColor}
          />
        </ToolRow>
      </ToolRows>
    ),
  };

  // Tablet: every tool in its own card, all at once.
  if (cards) {
    return (
      <ToolCardGrid>
        {items.map((it) => (
          <ToolCard key={it.key} title={it.label} value={it.value} icon={it.icon}>
            {parts[it.key]}
          </ToolCard>
        ))}
      </ToolCardGrid>
    );
  }

  return (
    <View style={styles.stack}>
      <ToolDial big items={items} active={p.tool} onSelect={p.onSelectTool} />
      {parts[p.tool]}
    </View>
  );
};

/** Dial (head row + two grid rows), then the active tool's two rows, on the `ToolGrid` (#273). */
const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
});
