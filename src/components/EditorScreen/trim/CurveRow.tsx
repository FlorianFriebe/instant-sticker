/** The row under the curves (#420): ruler and trash for the selected point, or the ruler for the whole clip. */
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Trash } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii } from '../../../theme';
import { EditorButton, ScrubRuler } from '../../ui';
import { Text } from '../../ui/Text';
import { formatSpeed } from '../crop/editorFormat';
import { SPEED_RULER, VOLUME_RULER } from '../editorOptions';
import type { Curves } from './useCurves';

const ICON = 15;

export function CurveRow({ curves }: { curves: Curves }) {
  const { colors } = useTheme();
  if (curves.needsPoint) {
    return (
      <View style={[styles.hint, { backgroundColor: colors.control }]}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.hintText, { color: colors.textSecondary }]}>Punkt antippen, um ihn zu ändern</Text>
      </View>
    );
  }
  const tempo = curves.kind === 'tempo';
  const range = tempo ? SPEED_RULER : VOLUME_RULER;
  return (
    <View style={styles.row}>
      <View style={styles.three}>
        <ScrubRuler key={curves.kind} compact fieldLabel={tempo ? 'Tempo' : 'Lautst.'} {...range} value={curves.value} resetValue={range.reset}
          onChange={curves.setValue} format={tempo ? formatSpeed : (v) => `${v} %`} accessibilityLabel={tempo ? 'Tempo' : 'Lautstärke'} />
      </View>
      {curves.selected ? (
        <EditorButton style={styles.cell} accessibilityLabel="Punkt löschen" onPress={curves.removeSelected}
          icon={() => <Trash size={ICON} color={colors.danger} weight="bold" />} />
      ) : null}
    </View>
  );
}

/** One of the timeline's four columns, and three of them with their gaps. */
const cell: ViewStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, paddingHorizontal: Control.gap };
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Control.gap },
  cell,
  three: { flexGrow: 3, flexShrink: 1, flexBasis: 2 * Control.gap, minWidth: 0 },
  hint: { height: Control.height, borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Control.gap },
  hintText: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
});
