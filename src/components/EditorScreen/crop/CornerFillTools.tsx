/**
 * "Ecken füllen" window (#316), shown in place of the crop controls: Füllen (Aus, Verlauf,
 * Weiterziehen, Farbe), Weichheit (0..100 %), Tiefe (0..100 % into the middle) and Bereich / Farbe
 * (with one-tap switch when Farbe is chosen so all four ToolGrid rows fit cleanly).
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CaretLeft, Check, PaintBucket } from '../../../icons';
import { IconSwap } from '../../../motion';
import { Control, Fonts, FontSize, Radii, Space, ToolGrid } from '../../../theme';
import { useTheme } from '../../../ThemeContext';
import type { CornerFill, CornerFillMode } from '../../../types';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { Text } from '../../ui/Text';
import { ColorPanel } from '../color/ColorPanel';
import { CORNER_DEPTH_RULER, CORNER_SOFTNESS_RULER } from '../editorOptions';
import { CornerIcon } from '../ToolIcons';
import { BackLevels, useBackLayer } from '../../../navigation';
import { OneColumn, useControl, useToolCards } from '../../ui/controlSize';
import { CORNER_FILL_NAMES } from './cornerFillMath';

/** Kinds with their share of the 12 columns: "Weiterziehen" needs the most room for its word. */
const MODES: { mode: CornerFillMode; columns: number }[] = [
  { mode: 'off', columns: 2 }, { mode: 'blur', columns: 3 }, { mode: 'extend', columns: 4 }, { mode: 'color', columns: 3 },
];

interface CornerFillToolsProps {
  value: CornerFill;
  onChange: (value: CornerFill) => void;
  onDone: () => void;
  /** Mean picture colour next to the gaps ("Rand"). */
  edgeColor: string;
  recentColors: string[];
  onRememberColor: (hex: string) => void;
}

const CORNERS = [{ label: 'Oben links', bit: 0 }, { label: 'Oben rechts', bit: 1 }, { label: 'Unten links', bit: 3 }, { label: 'Unten rechts', bit: 2 }];
const ICON = 22;
/** Dots under a page of tablet cards (`CardPager`: gap + dot row). */
const PAGER_DOTS = Space.xs + Space.lg;

/** Greys out a row that does nothing for the chosen kind. */
function Dimmed({ off, children }: { off: boolean; children: React.ReactNode }) {
  return (
    <View pointerEvents={off ? 'none' : 'auto'} importantForAccessibility={off ? 'no-hide-descendants' : 'auto'}
      style={[styles.fill, off ? styles.dim : null]}>
      {children}
    </View>
  );
}

export function CornerFillTools({ value, onChange, onDone, edgeColor, recentColors, onRememberColor }: CornerFillToolsProps) {
  const { colors } = useTheme();
  const [pickingAreaForColor, setPickingAreaForColor] = useState(false);
  const change = (patch: Partial<CornerFill>) => onChange({ ...value, ...patch });
  const off = value.mode === 'off';
  const colorMode = value.mode === 'color';
  const showColorRow = colorMode && !pickingAreaForColor;
  const activeHex = value.edgeColor ? edgeColor : value.color;
  const cards = useToolCards();
  const c = useControl();
  useBackLayer(true, onDone, BackLevels.editor);
  const rows = (
    <ToolRows>
        <ToolRow label="Füllen">
          {MODES.map(({ mode, columns }) => (
            <EditorButton key={mode} label={CORNER_FILL_NAMES[mode]} selected={value.mode === mode} style={{ flex: columns }}
              onPress={() => {
                if (mode === 'color') setPickingAreaForColor(false);
                change({ mode });
              }} />
          ))}
        </ToolRow>
        <ToolRow label="Weichheit" grid>
          <Dimmed off={off}>
            <ScrubRuler compact {...CORNER_SOFTNESS_RULER} resetValue={CORNER_SOFTNESS_RULER.reset} value={value.softnessPx}
              onChange={(softnessPx) => change({ softnessPx })} format={(v) => `${v} %`} accessibilityLabel="Weichheit" />
          </Dimmed>
        </ToolRow>
        <ToolRow label="Tiefe" grid>
          <Dimmed off={off}>
            <ScrubRuler compact {...CORNER_DEPTH_RULER} resetValue={CORNER_DEPTH_RULER.reset} value={value.depthPct}
              onChange={(depthPct) => change({ depthPct })} format={(v) => `${v} %`} accessibilityLabel="Tiefe in die Mitte" />
          </Dimmed>
        </ToolRow>
        <ToolRow label={showColorRow ? 'Farbe' : 'Bereich'} grid={showColorRow}>
          {showColorRow ? (
            <View style={styles.fill}>
              <ColorPanel id="cornerFill" value={value.edgeColor ? null : value.color}
                slots={5} size={Control.swatch} recent={recentColors} onRemember={onRememberColor}
                edge={{ hex: edgeColor, selected: value.edgeColor, onPress: () => change({ edgeColor: true }) }}
                onSelect={(color) => { if (color) change({ color, edgeColor: false }); }} />
            </View>
          ) : (
            <>
              {CORNERS.map(({ label, bit: i }) => <EditorButton key={label} accessibilityLabel={label} role="switch" style={styles.corner}
                selected={Boolean(value.corners & (1 << i))} onPress={() => change({ corners: value.corners ^ (1 << i) })}
                icon={(ic) => <View style={{ transform: [{ rotate: `${i * 90}deg` }] }}><CornerIcon size={ICON} color={ic} /></View>} />)}
              <EditorButton label="Seiten" role="switch" accessibilityLabel="Leere Seiten mitfüllen" style={colorMode ? styles.sidesCompact : styles.sides}
                selected={value.sides} onPress={() => change({ sides: !value.sides })} />
            </>
          )}
          {colorMode && (
            <EditorButton
              accessibilityLabel={showColorRow ? 'Ecken und Seiten wählen' : 'Farbe wählen'}
              style={styles.flipBtn}
              onPress={() => setPickingAreaForColor(showColorRow)}
              icon={(ic) => (
                <IconSwap iconKey={showColorRow ? 'area' : 'color'} effect="spin">
                  {showColorRow ? (
                    <CornerIcon size={ICON} color={ic} />
                  ) : (
                    <View style={[styles.colorDot, { backgroundColor: activeHex, borderColor: colors.line }]} />
                  )}
                </IconSwap>
              )}
            />
          )}
        </ToolRow>
    </ToolRows>
  );
  return (
    <View testID={cards ? 'corner-fill-card' : undefined}
      style={cards ? [styles.card, { gap: c.rowGap, backgroundColor: colors.toolCard }] : styles.stack}>
      <View style={[styles.header, cards && { height: c.height }]}>
        <EditorButton style={styles.back} icon={(ic) => <CaretLeft size={ICON} color={ic} weight="bold" />} accessibilityLabel="Zurück" onPress={onDone} />
        <View style={styles.titleBox}>
          {cards ? <PaintBucket size={ICON} color={colors.accent} weight="bold" /> : null}
          <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>Ecken füllen</Text>
        </View>
        <EditorButton style={styles.done} selected icon={(ic) => <Check size={ICON} color={ic} weight="bold" />} label="Fertig" onPress={onDone} />
      </View>
      {/* Upright the four rows stand in two columns of the wide card; across in one. */}
      {cards ? <View style={styles.body}>{rows}</View> : <OneColumn>{rows}</OneColumn>}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  header: { height: ToolGrid.headHeight, flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  back: { flex: 2 },
  done: { flex: 3 },
  titleBox: { flex: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.sm },
  title: { flexShrink: 1, textAlign: 'center', fontFamily: Fonts.semibold, fontSize: FontSize.body },
  /** Tablet: fills the card area like a page of crop cards; the room of their dots stays free below. */
  card: { flex: 1, minWidth: 0, borderRadius: Radii.lg, padding: Space.md, marginBottom: PAGER_DOTS },
  body: { flex: 1 },
  fill: { flex: 1 },
  dim: { opacity: 0.4 },
  flipBtn: { width: Control.height },
  colorDot: { width: Space.lg, height: Space.lg, borderRadius: Radii.swatch, borderWidth: 1 },
  /** Bereich: four corners at 2 of 12 columns each, "Seiten" the other 4. */
  corner: { flex: 2 },
  sides: { flex: 4 },
  sidesCompact: { flex: 3 },
});
