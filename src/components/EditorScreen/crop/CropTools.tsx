/** "Zuschnitt" tab: sub-tabs Zuschnitt, Drehen, Rundung and Kontur (K1, #298) with their rows. */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ArrowClockwise, Crop } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, ToolGrid } from '../../../theme';
import { mixedRadii } from './cornerRoundingMath';
import type { CornerRadii, BorderKind, AspectLock, NormalizedCrop, UnlockedCropMode } from '../../../types';
import { ScrubRuler, SegmentedTabs, ToolCard, ToolCardGrid, ToolRow, ToolRows } from '../../ui';
import { useToolCards } from '../../ui/controlSize';
import { ColorPanel } from '../color/ColorPanel';
import { BORDER_GAP_RULER, BORDER_RULER, RATIO_PILLS } from '../editorOptions';
import { BorderKindButtons } from './BorderKindButtons';
import { shownBorderKind, tapBorderKind } from './borderKindMath';
import { CornerTools } from './CornerTools';
import { formatNumber } from './editorFormat';
import { FormatTiles } from './FormatTiles';
import { RatioCard } from './RatioCard';
import { CornerIcon, RingIcon } from '../ToolIcons';
import type { CropHelp } from './useCropHelp';
import { useRatioPills } from './useRatioPills';
import { lockOrientation, pillLock } from './ratioMath';
import { orientationLabel, withAngle, type Orientation } from './orientMath';
import type { useHorizon } from './useHorizon';
import { CardPager } from '../wide/CardPager';
import { TurnTools, type TiltControl } from './TurnTools';

export type CropTool = 'format' | 'turn' | 'corner' | 'border';

interface CropToolsProps {
  tool: CropTool;
  cornerFillActive: boolean;
  /** Name of the chosen fill ("Verlauf" …) for the "Ecken" button, null while off (#316). */
  cornerFillName: string | null;
  onOpenCornerFill: () => void;
  onSelectTool: (tool: CropTool) => void;
  aspectLock: AspectLock;
  unlockedCropMode: UnlockedCropMode;
  onSelectAspect: (next: AspectLock) => void;
  onAutoCrop: () => void;
  /** Areas "Auto" switches between (#462), the current one; missing when there is only one. */
  autoStates?: { count: number; index: number };
  onSubjectCrop: () => void;
  inset: { pixels: number; min: number; max: number; set: (px: number) => void };
  help: CropHelp;
  onApplyPreset: (preset: NormalizedCrop, selected: UnlockedCropMode) => void;
  cornerRadiusRatio: number;
  cornerRadii: CornerRadii;
  onChangeCorner: (mask: number, ratio: number) => void;
  /** "Eigene" rounding (%), see useCornerOwn. */
  cornerOwn: number;
  onFollowCornerOwn: (percent: number) => void;
  onSaveCornerOwn: (percent: number) => void;
  borderKind: BorderKind;
  onChangeBorderKind: (kind: BorderKind) => void;
  borderGapPx: number;
  onChangeBorderGap: (px: number) => void;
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
    onTurnLeft: () => void;
    onFlip: () => void;
    horizon: ReturnType<typeof useHorizon>;
    onMirror: () => void;
    tilt: TiltControl;
  } | null;
}

const FULL_PRESET: NormalizedCrop = { x: 0, y: 0, width: 1, height: 1 };
/** Icon in a tablet card's title. */
const CARD_ICON = 20;
/** Icon in a sub-tab. */
const TAB_ICON = 15;

interface CropItem {
  key: CropTool;
  label: string;
  /** Current value, shown in the tablet card's title. */
  value: string;
  icon: (color: string) => React.ReactNode;
}

const percent = (ratio: number) => `${formatNumber(ratio * 100)} %`;
const px = (v: number) => (v <= 0 ? 'Aus' : `${v} px`);

/**
 * "Zuschnitt": sub-tabs (Zuschnitt, Drehen for photos, Rundung, Kontur) with the active tool's
 * rows below; on a tablet every tool in its own card. "Kontur" holds both the thickness and the
 * colour, like the outlines in Text and Freistellen.
 */
export const CropTools: React.FC<CropToolsProps> = (p) => {
  const { colors } = useTheme();
  // Width to bring back when the outline was turned off by tapping its kind again.
  const lastBorderPx = useRef(p.borderWidthPx);
  useEffect(() => {
    if (p.borderWidthPx > 0) lastBorderPx.current = p.borderWidthPx;
  }, [p.borderWidthPx]);
  const cards = useToolCards();
  const ratio = useRatioPills();
  const [editPill, setEditPill] = useState<number | null>(null);
  /** "Quer" chosen while no ratio is set. */
  const [landscape, setLandscape] = useState(false);
  // Upright the cards stand in two columns: room for fewer colour fields beside the pipette.
  const iconSize = cards ? CARD_ICON : TAB_ICON;
  const formatValue = p.aspectLock === 'free' ? { auto: 'Auto', full: 'Voll', free: 'Frei', subject: 'Motiv' }[p.unlockedCropMode] : p.aspectLock;
  const items: CropItem[] = [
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
    { key: 'corner', label: 'Rundung', value: mixedRadii(p.cornerRadii) ? 'Individuell' : percent(p.cornerRadiusRatio), icon: (c) => <CornerIcon size={iconSize} color={c} /> },
    { key: 'border', label: 'Kontur', value: px(p.borderWidthPx), icon: (c) => <RingIcon size={iconSize} color={c} /> },
  ];

  const parts: Record<CropTool, React.ReactNode> = {
    format: (
      <FormatTiles
        aspectLock={p.aspectLock}
        unlockedCropMode={p.unlockedCropMode}
        onSelectAspect={p.onSelectAspect}
        onAutoCrop={p.onAutoCrop}
        autoStates={p.autoStates}
        onFull={() => p.onApplyPreset(FULL_PRESET, 'full')}
        onSubject={p.onSubjectCrop}
        pills={ratio.pills}
        defaults={RATIO_PILLS}
        onEditPill={setEditPill}
        landscape={landscape}
        onLandscape={setLandscape}
        inset={p.inset}
        help={p.help}
        cornerFillName={p.cornerFillName}
        onOpenCornerFill={p.onOpenCornerFill}
      />
    ),
    turn: p.turn ? (
      <TurnTools busy={p.turn.busy} onTurn={p.turn.onTurn} onTurnLeft={p.turn.onTurnLeft} onMirror={p.turn.onMirror} onFlip={p.turn.onFlip} tilt={p.turn.tilt} horizon={p.turn.horizon} />
    ) : null,
    corner: (
      <CornerTools
        radii={p.cornerRadii}
        onChange={p.onChangeCorner}
        fillActive={p.cornerFillActive}
        onOpenFill={p.onOpenCornerFill}
        own={p.cornerOwn}
        onFollowOwn={p.onFollowCornerOwn}
        onSaveOwn={p.onSaveCornerOwn}
      />
    ),
    border: (
      <ToolRows>
        <ToolRow label="Art">
          <BorderKindButtons value={shownBorderKind(p.borderKind, p.borderWidthPx)} onChange={(kind) => {
            const next = tapBorderKind(shownBorderKind(p.borderKind, p.borderWidthPx), kind, p.borderWidthPx,
              lastBorderPx.current, BORDER_RULER.onDefault);
            if (next.kind !== p.borderKind) p.onChangeBorderKind(next.kind);
            if (next.widthPx !== p.borderWidthPx) p.onChangeBorderWidth(next.widthPx);
          }} />
        </ToolRow>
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
            slots={7}
            size={Control.swatch}
            recent={p.recentColors}
            onRemember={p.onRememberColor}
          />
        </ToolRow>
        <ToolRow label="Abstand">
          <ScrubRuler compact {...BORDER_GAP_RULER} resetValue={BORDER_GAP_RULER.reset} value={p.borderGapPx}
            onChange={p.onChangeBorderGap} format={(v) => `${v} px`} accessibilityLabel="Abstand der Kontur" />
        </ToolRow>
      </ToolRows>
    ),
  };

  const pill = editPill !== null && p.tool === 'format' ? editPill : null;
  const pillValue = pill !== null ? ratio.pills[pill] ?? null : null;
  const ratioCard = pill !== null && pillValue !== null ? (
    <RatioCard value={pillValue} fallback={RATIO_PILLS[pill] ?? pillValue}
      onChange={(next) => {
        ratio.setPill(pill, next);
        p.onSelectAspect(pillLock(next, landscape || lockOrientation(p.aspectLock) === 'landscape'));
      }}
      onClose={() => setEditPill(null)}
    />
  ) : null;

  // Tablet: two cards per page.
  if (cards) {
    const page = p.tool === 'turn' || p.tool === 'border' ? 1 : 0;
    const pages = [0, 1].map((index) => (
      <ToolCardGrid key={index} paged>
        {items.filter((it) => index === 0 ? it.key === 'format' || it.key === 'corner' : it.key === 'turn' || it.key === 'border').map((it) => (
          <ToolCard key={it.key} title={it.label} value={it.value} icon={it.icon}>
            {parts[it.key]}
            {it.key === 'format' ? ratioCard : null}
          </ToolCard>
        ))}
      </ToolCardGrid>
    ));
    return <CardPager pages={pages} page={page} disabled={editPill !== null} onChange={(i) => p.onSelectTool(i === 0 ? 'format' : p.turn ? 'turn' : 'border')} />;
  }

  return (
    <View style={styles.stack}>
      <SegmentedTabs<CropTool>
        shape="control"
        height={ToolGrid.headHeight}
        options={items.map((it) => ({
          value: it.key,
          label: it.label,
          icon: (on: boolean) => it.icon(on ? colors.accent : colors.textSecondary),
        }))}
        value={p.tool}
        onChange={(tool) => {
          setEditPill(null);
          p.onSelectTool(tool);
        }}
      />
      {parts[p.tool]}
      {ratioCard}
    </View>
  );
};

/** Sub-tabs (head row), then the active tool's rows, on the `ToolGrid` (#298). */
const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
});
