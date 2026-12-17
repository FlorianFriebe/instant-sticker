/** Full-height corner repair tool shown in place of the crop controls. */
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { CaretLeft, Check } from '../../../icons';
import { Control, Fonts, FontSize, ToolGrid } from '../../../theme';
import { useTheme } from '../../../ThemeContext';
import type { CornerFill, CornerFillMode } from '../../../types';
import { EditorButton, ScrubRuler, ToolRow, ToolRows } from '../../ui';
import { Text } from '../../ui/Text';
import { ColorPanel } from '../color/ColorPanel';
import { CORNER_FILL_RULER } from '../editorOptions';
import { CornerIcon } from '../ToolIcons';
import { BackLevels, useBackLayer } from '../../../navigation';
import { OneColumn } from '../../ui/controlSize';

export const CORNER_FILL_CHOICES: { mode: CornerFillMode; label: string }[] = [
  { mode: 'off', label: 'Aus' },
  { mode: 'edge', label: 'Randfarbe' },
  { mode: 'extend', label: 'Weiterziehen' },
  { mode: 'color', label: 'Farbe' },
];

interface CornerFillToolsProps {
  value: CornerFill;
  onChange: (value: CornerFill) => void;
  onDone: () => void;
  recentColors: string[];
  suggestions: string[];
  onRememberColor: (hex: string) => void;
}

const CORNERS = [{ label: 'Oben links', bit: 0 }, { label: 'Oben rechts', bit: 1 }, { label: 'Unten links', bit: 3 }, { label: 'Unten rechts', bit: 2 }];
const ICON = 22;

function FillIcon({ mode, chosenColor, color }: { mode: CornerFillMode; chosenColor: string; color: string }) {
  return (
    <Svg width={ICON} height={ICON} viewBox="0 0 24 24">
      <Path d="M2 22V2H22" stroke={color} fill="none" strokeWidth={1.5} />
      <Path d="M2 15Q2 2 15 2H2Z" fill={mode === 'color' ? chosenColor : mode === 'edge' ? color : 'none'} stroke={color} />
      {mode === 'extend' && <Path d="M2 7L7 2M2 12L12 2" stroke={color} strokeWidth={1.5} />}
      <Path d="M2 15Q2 2 15 2H22V22H2Z" fill={color} opacity={0.3} />
    </Svg>
  );
}

export function CornerFillTools({ value, onChange, onDone, recentColors, suggestions, onRememberColor }: CornerFillToolsProps) {
  const { colors } = useTheme();
  const change = (patch: Partial<CornerFill>) => onChange({ ...value, ...patch });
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
          {CORNER_FILL_CHOICES.map(({ mode, label }) => (
            <EditorButton key={mode} accessibilityLabel={label} selected={value.mode === mode}
              icon={(c) => <FillIcon mode={mode} chosenColor={value.color} color={c} />}
              onPress={() => change({ mode })} />
          ))}
        </ToolRow>
        <ToolRow label="Übergang" grid>
          <View pointerEvents={value.mode === 'off' ? 'none' : 'auto'} importantForAccessibility={value.mode === 'off' ? 'no-hide-descendants' : 'auto'} style={[styles.fill, { opacity: value.mode === 'off' ? 0.4 : 1 }]}>
            <ScrubRuler compact {...CORNER_FILL_RULER} resetValue={CORNER_FILL_RULER.reset} value={value.transitionPx}
              onChange={(transitionPx) => change({ transitionPx })} format={(v) => `${v} px`} accessibilityLabel="Übergang" />
          </View>
        </ToolRow>
        <ToolRow label="Farbe" grid>
          {value.mode === 'color' ? <ColorPanel id="cornerFill" value={value.color} slots={7 - suggestions.length} suggestions={suggestions} size={Control.swatch}
            onSelect={(color) => { if (color) change({ color }); }} recent={recentColors} onRemember={onRememberColor} /> :
            <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={[styles.fill, { opacity: 0.4 }]}>
              <ColorPanel id="cornerFillDisabled" value={value.color} slots={7 - suggestions.length} suggestions={suggestions} size={Control.swatch}
                onSelect={() => {}} recent={recentColors} onRemember={onRememberColor} />
            </View>}
        </ToolRow>
        <ToolRow label="Ecken">
          {CORNERS.map(({ label, bit: i }) => <EditorButton key={label} accessibilityLabel={label} role="switch"
            selected={Boolean(value.corners & (1 << i))} onPress={() => change({ corners: value.corners ^ (1 << i) })}
            icon={(c) => <View style={{ transform: [{ rotate: `${i * 90}deg` }] }}><CornerIcon size={ICON} color={c} /></View>} />)}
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
});
