import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowClockwise, Crop } from '../../../icons';
import { Control, Space } from '../../../theme';
import type { AspectLock, NormalizedCrop } from '../../../types';
import { ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { BORDER_RULER, PALETTE } from '../editorOptions';
import { CornerTools } from './CornerTools';
import { formatNumber } from './editorFormat';
import { FormatTiles, isFullCrop } from './FormatTiles';
import { ToolDial, type DialItem } from '../ToolDial';
import { CornerIcon, RingIcon } from '../ToolIcons';
import { orientationLabel, withAngle, type Orientation } from './orientMath';
import { TurnTools, type TiltControl } from './TurnTools';

export type CropTool = 'format' | 'turn' | 'corner' | 'border';

interface CropToolsProps {
  tool: CropTool;
  onSelectTool: (tool: CropTool) => void;
  aspectLock: AspectLock;
  crop: NormalizedCrop;
  customAspect: { w: number; h: number };
  onChangeCustomAspect: (next: { w: number; h: number }) => void;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  onApplyPreset: (preset: NormalizedCrop) => void;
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
const ICON = 20;

const percent = (ratio: number) => `${formatNumber(ratio * 100)} %`;
const px = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

/**
 * "Zuschnitt": a dial of tools (Format, Drehen for photos, Rundung, Kontur), each
 * showing its value, with the active tool's controls below. "Kontur" holds both the
 * thickness and the colour, like the outlines in Text and Freistellen.
 */
export const CropTools: React.FC<CropToolsProps> = (p) => {
  const formatValue =
    p.aspectLock !== 'free' ? p.aspectLock : isFullCrop(p.crop) ? 'Voll' : 'Frei';
  const items: DialItem<CropTool>[] = [
    { key: 'format', label: 'Format', value: formatValue, icon: (c) => <Crop size={ICON} color={c} weight="bold" /> },
    ...(p.turn
      ? [
          {
            key: 'turn' as const,
            label: 'Drehen',
            value: orientationLabel(withAngle(p.turn.orientation, p.turn.tilt.angle)),
            icon: (c: string) => <ArrowClockwise size={ICON} color={c} weight="bold" />,
          },
        ]
      : []),
    { key: 'corner', label: 'Rundung', value: percent(p.cornerRadiusRatio), icon: (c) => <CornerIcon size={ICON} color={c} /> },
    { key: 'border', label: 'Kontur', value: px(p.borderWidthPx), icon: (c) => <RingIcon size={ICON} color={c} /> },
  ];

  return (
    <View style={styles.stack}>
      <ToolDial items={items} active={p.tool} onSelect={p.onSelectTool} />
      {p.tool === 'format' ? (
        <FormatTiles
          aspectLock={p.aspectLock}
          crop={p.crop}
          customAspect={p.customAspect}
          onChangeCustomAspect={p.onChangeCustomAspect}
          onSelectAspect={p.onSelectAspect}
          onAutoCrop={p.onAutoCrop}
          onFull={() => p.onApplyPreset(FULL_PRESET)}
        />
      ) : null}
      {p.tool === 'turn' && p.turn ? (
        <TurnTools busy={p.turn.busy} onTurn={p.turn.onTurn} onMirror={p.turn.onMirror} tilt={p.turn.tilt} />
      ) : null}
      {p.tool === 'corner' ? (
        <CornerTools
          percent={Math.round(p.cornerRadiusRatio * 1000) / 10}
          onChange={(v) => p.onChangeCorner(v / 100)}
          own={p.cornerOwn}
          onFollowOwn={p.onFollowCornerOwn}
          onSaveOwn={p.onSaveCornerOwn}
        />
      ) : null}
      {p.tool === 'border' ? (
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
              swatches={PALETTE.slice(0, 6)}
              size={Control.swatch}
              recent={p.recentColors}
              onRemember={p.onRememberColor}
              recentCount={2}
            />
          </ToolRow>
        </ToolRows>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
});
