import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowClockwise, Crop, Drop, Star } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import type { AspectLock, NormalizedCrop } from '../../types';
import { Button, ScrubRuler } from '../ui';
import { ColorPanel } from './ColorPanel';
import { BORDER_RULER, colorName, CORNER_RULER, PALETTE } from './editorOptions';
import { formatNumber } from './editorFormat';
import { FormatTiles, isFullCrop } from './FormatTiles';
import { ToolDial, type DialItem } from './ToolDial';
import { CornerIcon, RingIcon } from './ToolIcons';
import { orientationLabel, type Orientation } from './orientMath';
import { TurnTools } from './TurnTools';

export type CropTool = 'format' | 'turn' | 'corner' | 'border' | 'color';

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
  borderWidthPx: number;
  onChangeBorderWidth: (px: number) => void;
  borderColor: string;
  onSelectBorderColor: (hex: string) => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
  /** "Drehen" (photos only); null hides the tool. */
  /** "Mein Stil": save the current look, or apply the saved one. */
  myStyle: { hasSaved: boolean; justSaved: boolean; save: () => void; apply: () => void };
  turn: { orientation: Orientation; busy: boolean; onTurn: () => void; onMirror: () => void } | null;
}

const FULL_PRESET: NormalizedCrop = { x: 0, y: 0, width: 1, height: 1 };
const ICON = 20;

const percent = (ratio: number) => `${formatNumber(ratio * 100)} %`;
const px = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

/**
 * "Zuschnitt": a dial of tools (Format, Drehen for photos, Rundung, Kontur, Farbe), each
 * showing its value, with the active tool's controls below.
 */
export const CropTools: React.FC<CropToolsProps> = (p) => {
  const { colors } = useTheme();
  const formatValue =
    p.aspectLock !== 'free' ? p.aspectLock : isFullCrop(p.crop) ? 'Voll' : 'Frei';
  const items: DialItem<CropTool>[] = [
    { key: 'format', label: 'Format', value: formatValue, icon: (c) => <Crop size={ICON} color={c} weight="bold" /> },
    ...(p.turn
      ? [
          {
            key: 'turn' as const,
            label: 'Drehen',
            value: orientationLabel(p.turn.orientation),
            icon: (c: string) => <ArrowClockwise size={ICON} color={c} weight="bold" />,
          },
        ]
      : []),
    { key: 'corner', label: 'Rundung', value: percent(p.cornerRadiusRatio), icon: (c) => <CornerIcon size={ICON} color={c} /> },
    { key: 'border', label: 'Kontur', value: px(p.borderWidthPx), icon: (c) => <RingIcon size={ICON} color={c} /> },
    { key: 'color', label: 'Farbe', value: colorName(p.borderColor), icon: (c) => <Drop size={ICON} color={c} weight="bold" /> },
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
      {p.tool === 'format' ? (
        <View style={styles.styleRow}>
          <Button
            label={p.myStyle.justSaved ? 'Gemerkt' : 'Stil merken'}
            variant="secondary"
            height={40}
            onPress={p.myStyle.save}
            style={styles.flex}
          />
          <Button
            label="Mein Stil"
            height={40}
            icon={<Star size={16} color={colors.accentOn} weight="fill" />}
            onPress={p.myStyle.apply}
            disabled={!p.myStyle.hasSaved}
            style={styles.flex}
          />
        </View>
      ) : null}
      {p.tool === 'turn' && p.turn ? (
        <TurnTools busy={p.turn.busy} onTurn={p.turn.onTurn} onMirror={p.turn.onMirror} />
      ) : null}
      {p.tool === 'corner' ? (
        <ScrubRuler
          value={Math.round(p.cornerRadiusRatio * 1000) / 10}
          min={CORNER_RULER.min}
          max={CORNER_RULER.max}
          step={CORNER_RULER.step}
          stops={CORNER_RULER.stops}
          resetValue={CORNER_RULER.reset}
          onChange={(v) => p.onChangeCorner(v / 100)}
          format={(v) => `${formatNumber(v)} %`}
          caption="Rundung"
          accessibilityLabel="Rundung der Ecken"
        />
      ) : null}
      {p.tool === 'border' ? (
        <ScrubRuler
          value={p.borderWidthPx}
          min={BORDER_RULER.min}
          max={BORDER_RULER.max}
          step={BORDER_RULER.step}
          stops={BORDER_RULER.stops}
          resetValue={BORDER_RULER.onDefault}
          onChange={p.onChangeBorderWidth}
          format={(v) => `${v} px`}
          caption="Dicke"
          accessibilityLabel="Dicke der Kontur"
        />
      ) : null}
      {p.tool === 'color' ? (
        <ColorPanel
          id="border"
          value={p.borderColor}
          onSelect={(hex) => {
            if (hex) p.onSelectBorderColor(hex);
          }}
          swatches={PALETTE}
          size={32}
          recent={p.recentColors}
          onRemember={p.onRememberColor}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: Space.lg },
  styleRow: { flexDirection: 'row', gap: Space.md },
  flex: { flex: 1 },
});
