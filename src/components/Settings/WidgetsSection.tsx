/** Settings section "Widgets": every widget on the home screen with its own colour; a tap opens its page. */
import { StyleSheet, View } from 'react-native';
import { CaretRight, SquaresFour } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { SettingsRow } from '../SettingsRow';
import { Text } from '../ui/Text';
import { SettingsDivider, SettingsSection } from './SettingsSection';
import { usePlacedWidgets } from './usePlacedWidgets';

const DOT = 22;

export function WidgetsSection() {
  const { colors } = useTheme();
  const { widgets, open } = usePlacedWidgets();
  if (!widgets) return null;
  return (
    <SettingsSection label="Widgets">
      {widgets.length === 0 ? (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Noch kein Widget auf deinem Startbildschirm. Halte dort eine freie Stelle gedrückt, öffne „Widgets“ und such nach
          Instant Sticker. Danach kannst du hier jedem Widget eine eigene Farbe geben.
        </Text>
      ) : (
        widgets.map((widget, i) => (
          <View key={widget.id}>
            {i > 0 ? <SettingsDivider /> : null}
            <SettingsRow
              icon={<SquaresFour size={18} color={colors.textPrimary} weight="bold" />}
              title={widget.name}
              subtitle={`Farbe: ${widget.colorName}`}
              onPress={() => open(widget.id)}
              right={
                <View style={styles.right}>
                  <View style={[styles.dot, { backgroundColor: widget.color, borderColor: colors.handle }]} />
                  <CaretRight size={16} color={colors.textSecondary} weight="bold" />
                </View>
              }
            />
          </View>
        ))
      )}
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
    lineHeight: FontSize.body * 1.4,
    paddingVertical: Space.md,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  dot: { width: DOT, height: DOT, borderRadius: Radii.swatch, borderWidth: StyleSheet.hairlineWidth },
});
