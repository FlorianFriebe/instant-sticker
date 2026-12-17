/**
 * "Ecken füllen" window (#316), shown in place of the crop controls: Füllen (Aus, Verlauf,
 * Weiterziehen, Farbe), Weichheit (free 0..30 px), Bereich (four corners and the sides) and Farbe
 * ("Rand", own colours, pipette; only for "Farbe").
 */
import { StyleSheet, View } from 'react-native';
import { CaretLeft, Check } from '../../../icons';
import { Control, Fonts, FontSize, ToolGrid } from '../../../theme';
import { useTheme } from '../../../ThemeContext';
import type { CornerFill, CornerFillMode } from '../../../types';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { Text } from '../../ui/Text';
import { ColorPanel } from '../color/ColorPanel';
import { CORNER_SOFTNESS_RULER } from '../editorOptions';
import { CornerIcon } from '../ToolIcons';
import { BackLevels, useBackLayer } from '../../../navigation';
import { OneColumn } from '../../ui/controlSize';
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
  const change = (patch: Partial<CornerFill>) => onChange({ ...value, ...patch });
  const off = value.mode === 'off';
  useBackLayer(true, onDone, BackLevels.editor);
  return (
    <View style={styles.stack}>
      <View style={styles.header}>
        <EditorButton style={styles.back} icon={(c) => <CaretLeft size={ICON} color={c} />} accessibilityLabel="Zurück" onPress={onDone} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>Ecken füllen</Text>
        <EditorButton style={styles.done} selected icon={(c) => <Check size={ICON} color={c} />} label="Fertig" onPress={onDone} />
      </View>
      <OneColumn><ToolRows>
        <ToolRow label="Füllen">
          {MODES.map(({ mode, columns }) => (
            <EditorButton key={mode} label={CORNER_FILL_NAMES[mode]} selected={value.mode === mode} style={{ flex: columns }}
              onPress={() => change({ mode })} />
          ))}
        </ToolRow>
        <ToolRow label="Weichheit" grid>
          <Dimmed off={off}>
            <ScrubRuler compact {...CORNER_SOFTNESS_RULER} resetValue={CORNER_SOFTNESS_RULER.reset} value={value.softnessPx}
              onChange={(softnessPx) => change({ softnessPx })} format={(v) => `${v} px`} accessibilityLabel="Weichheit" />
          </Dimmed>
        </ToolRow>
        <ToolRow label="Bereich">
          {CORNERS.map(({ label, bit: i }) => <EditorButton key={label} accessibilityLabel={label} role="switch" style={styles.corner}
            selected={Boolean(value.corners & (1 << i))} onPress={() => change({ corners: value.corners ^ (1 << i) })}
            icon={(c) => <View style={{ transform: [{ rotate: `${i * 90}deg` }] }}><CornerIcon size={ICON} color={c} /></View>} />)}
          <EditorButton label="Seiten" role="switch" accessibilityLabel="Leere Seiten mitfüllen" style={styles.sides}
            selected={value.sides} onPress={() => change({ sides: !value.sides })} />
        </ToolRow>
        <ToolRow label="Farbe" grid>
          <Dimmed off={value.mode !== 'color'}>
            <ColorPanel id={value.mode === 'color' ? 'cornerFill' : 'cornerFillDisabled'} value={value.edgeColor ? null : value.color}
              slots={6} size={Control.swatch} recent={recentColors} onRemember={onRememberColor}
              edge={{ hex: edgeColor, selected: value.edgeColor, onPress: () => change({ edgeColor: true }) }}
              onSelect={(color) => { if (color) change({ color, edgeColor: false }); }} />
          </Dimmed>
        </ToolRow>
      </ToolRows></OneColumn>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Control.rowGap },
  header: { height: ToolGrid.headHeight, flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  back: { flex: 2 },
  done: { flex: 3 },
  title: { flex: 7, textAlign: 'center', fontFamily: Fonts.semibold, fontSize: FontSize.body },
  fill: { flex: 1 },
  dim: { opacity: 0.4 },
  /** Bereich: four corners at 2 of 12 columns each, "Seiten" the other 4. */
  corner: { flex: 2 },
  sides: { flex: 4 },
});
