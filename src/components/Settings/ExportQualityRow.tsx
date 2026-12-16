/** Shows the four export priorities on the Editor settings page. */
import { StyleSheet, View } from 'react-native';
import { Gauge } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Space } from '../../theme';
import { SettingsRow } from '../SettingsRow';
import { EditorButton } from '../ui';
import { EXPORT_QUALITY_OPTIONS, useExportQuality } from './exportQuality';

export function ExportQualityRow() {
  const { colors } = useTheme();
  const [value, setValue] = useExportQuality();
  return (
    <View style={styles.wrap}>
      <SettingsRow
        icon={<Gauge size={18} color={colors.textPrimary} weight="bold" />}
        title="Export-Qualität"
        subtitle="Die App wählt selbst zwischen Schärfe und Flüssigkeit."
        right={null}
      />
      <View style={styles.buttons} accessibilityRole="radiogroup">
        {EXPORT_QUALITY_OPTIONS.map((option) => (
          <EditorButton key={option.value} label={option.label} selected={value === option.value}
            onPress={() => setValue(option.value)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: Space.md },
  buttons: { flexDirection: 'row', gap: Space.xs },
});
