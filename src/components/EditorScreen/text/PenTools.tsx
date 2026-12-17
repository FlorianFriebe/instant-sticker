/** "Text → Stift": draw lines on the sticker; thickness, colour, the eraser and taking lines back, row by row. */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { ArrowCounterClockwise, Circle, Eraser, Highlighter, PencilSimple, Square, Trash } from '../../../icons';
import { Control, Radii, Space } from '../../../theme';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { ColorPanel } from '../color/ColorPanel';
import { PEN_RULER } from '../editorOptions';
import type { EraserMode } from '../look/eraseMath';
import type { PenBrush, PenShape } from '../look/penShapeMath';

interface PenToolsProps {
  penColor: string;
  onSelectPenColor: (hex: string) => void;
  penSize: number;
  onChangePenSize: (size: number) => void;
  /** "Radierer": null = drawing. */
  eraser: EraserMode | null;
  onSelectEraser: (mode: EraserMode | null) => void;
  eraserSize: number;
  onChangeEraserSize: (size: number) => void;
  /** S6 (#278): "Pinsel" row, pen or marker (one is always on) and circle / rectangle (tap again = freehand). */
  brush: PenBrush;
  onSelectBrush: (brush: PenBrush) => void;
  shape: PenShape;
  onToggleShape: (shape: Exclude<PenShape, 'free'>) => void;
  strokeCount: number;
  onRemoveLast: () => void;
  onClear: () => void;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const ICON = 15;

/**
 * Rows: "Dicke" (pen, or the eraser while it is on, shown as a ring), "Farbe" (greyed while
 * erasing; a tap on a colour draws again) and "Radierer": Strich (whole lines) | Fläche (rub out),
 * tap the chosen one again to draw, plus "last line" and "all lines" as small icon buttons.
 */
export const PenTools: React.FC<PenToolsProps> = ({
  penColor,
  onSelectPenColor,
  penSize,
  onChangePenSize,
  eraser,
  onSelectEraser,
  eraserSize,
  onChangeEraserSize,
  brush,
  onSelectBrush,
  shape,
  onToggleShape,
  strokeCount,
  onRemoveLast,
  onClear,
  recentColors,
  onRememberColor,
}) => {
  const { colors } = useTheme();
  const erasing = eraser !== null;
  const pick = (mode: EraserMode) => onSelectEraser(eraser === mode ? null : mode);
  return (
    <ToolRows>
      <ToolRow label="Dicke">
        <ScrubRuler
          compact
          value={erasing ? eraserSize : penSize}
          min={PEN_RULER.min}
          max={PEN_RULER.max}
          step={PEN_RULER.step}
          stops={PEN_RULER.stops}
          resetValue={erasing ? PEN_RULER.reset * 2 : PEN_RULER.reset}
          onChange={erasing ? onChangeEraserSize : onChangePenSize}
          format={(v) => `${v} px`}
          accessibilityLabel={erasing ? 'Radierer-Breite' : 'Stiftdicke'}
          valueView={(v) => (erasing ? <EraserRing size={v} /> : <PenDot size={v} color={penColor} />)}
        />
      </ToolRow>
      <ToolRow label="Farbe">
        <View style={[styles.fill, erasing && styles.muted]}>
          <ColorPanel
            id="paint-pen"
            value={erasing ? null : penColor}
            onSelect={(hex) => {
              if (hex) onSelectPenColor(hex);
            }}
            slots={7}
            size={Control.swatch}
            recent={recentColors}
            onRemember={onRememberColor}
          />
        </View>
      </ToolRow>
      <ToolRow label="Pinsel">
        <EditorButton
          selected={!erasing && brush === 'pen'}
          icon={(c) => <PencilSimple size={ICON} color={c} weight="bold" />}
          accessibilityLabel="Pinsel: Stift"
          onPress={() => onSelectBrush('pen')}
        />
        <EditorButton
          selected={!erasing && brush === 'marker'}
          icon={(c) => <Highlighter size={ICON} color={c} weight="bold" />}
          accessibilityLabel="Pinsel: Marker"
          onPress={() => onSelectBrush('marker')}
        />
        <View style={[styles.divider, { backgroundColor: colors.handle }]} />
        <EditorButton
          selected={!erasing && shape === 'circle'}
          icon={(c) => <Circle size={ICON} color={c} weight="bold" />}
          accessibilityLabel="Form: Kreis"
          onPress={() => onToggleShape('circle')}
        />
        <EditorButton
          selected={!erasing && shape === 'rect'}
          icon={(c) => <Square size={ICON} color={c} weight="bold" />}
          accessibilityLabel="Form: Rechteck"
          onPress={() => onToggleShape('rect')}
        />
      </ToolRow>
      <ToolRow label="Radierer">
        <EditorButton
          label="Strich"
          selected={eraser === 'stroke'}
          disabled={strokeCount === 0 && eraser !== 'stroke'}
          icon={(c) => <Eraser size={ICON} color={c} weight="bold" />}
          accessibilityLabel="Radierer: ganze Linie"
          onPress={() => pick('stroke')}
        />
        <EditorButton
          label="Fläche"
          selected={eraser === 'area'}
          disabled={strokeCount === 0 && eraser !== 'area'}
          icon={(c) => <Eraser size={ICON} color={c} weight="fill" />}
          accessibilityLabel="Radierer: Fläche"
          onPress={() => pick('area')}
        />
        <EditorButton
          square
          grow={false}
          icon={(c) => <ArrowCounterClockwise size={ICON} color={c} weight="bold" />}
          disabled={strokeCount === 0}
          accessibilityLabel="Letzte Linie löschen"
          onPress={onRemoveLast}
        />
        <EditorButton
          square
          grow={false}
          icon={(c) => <Trash size={ICON} color={c} weight="bold" />}
          disabled={strokeCount === 0}
          accessibilityLabel="Alle Linien löschen"
          onPress={onClear}
        />
      </ToolRow>
    </ToolRows>
  );
};

/** The eraser as it will rub: a ring of its width (capped to the row). */
function EraserRing({ size }: { size: number }) {
  const { colors } = useTheme();
  const d = Math.max(4, Math.min(size, Control.height - 4));
  return <View style={[styles.ring, { width: d, height: d, borderColor: colors.textPrimary }]} />;
}

/** The pen tip as it will draw: a dot of the line's thickness (capped to the row) in its colour. */
function PenDot({ size, color }: { size: number; color: string }) {
  const { colors } = useTheme();
  const d = Math.max(2, Math.min(size, Control.height - 4));
  return <View style={[styles.dot, { width: d, height: d, backgroundColor: color, borderColor: colors.handle }]} />;
}

const styles = StyleSheet.create({
  dot: { borderRadius: Radii.pill, borderWidth: StyleSheet.hairlineWidth },
  ring: { borderRadius: Radii.pill, borderWidth: 1.5 },
  fill: { flex: 1 },
  muted: { opacity: 0.4 },
  divider: { width: 1, alignSelf: 'stretch', marginVertical: Space.sm },
});
