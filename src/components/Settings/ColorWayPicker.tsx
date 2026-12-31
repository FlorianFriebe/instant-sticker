/** "Farbe" in the settings: one square per app colour, the chosen one has a ring and a check mark. */
import { StyleSheet, View } from 'react-native';
import { Check } from '../../icons';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { COLOR_WAYS, Fonts, FontSize, paletteFor, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';

const SQUARE = 32;
const RING = 2;
const TOUCH = 48;

export function ColorWayPicker() {
  const { colors, colorWay, setColorWay } = useTheme();
  const chosen = COLOR_WAYS.find((w) => w.id === colorWay);
  return (
    <View style={styles.block}>
      <View style={styles.head}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Farbe</Text>
        <Text style={[styles.name, { color: colors.textSecondary }]}>{chosen?.name}</Text>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Farbe der App" style={styles.row}>
        {COLOR_WAYS.map((way) => {
          const on = way.id === colorWay;
          return (
            <PressableScale
              key={way.id}
              onPress={() => setColorWay(way.id)}
              accessibilityRole="radio"
              accessibilityLabel={way.name}
              accessibilityState={{ checked: on }}
              style={[styles.ring, { borderColor: on ? colors.textPrimary : 'transparent' }]}
            >
              <View style={[styles.square, { backgroundColor: way.base, borderColor: colors.handle }]}>
                {on ? <Check size={16} color={paletteFor(way.id, false).accentOn} weight="bold" /> : null}
              </View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: Space.sm, paddingVertical: Space.md },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  name: { fontFamily: Fonts.regular, fontSize: FontSize.md },
  row: { flexDirection: 'row', gap: Space.sm, marginLeft: -Space.xs },
  ring: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: Radii.lg,
    borderWidth: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  square: {
    width: SQUARE,
    height: SQUARE,
    borderRadius: Radii.control,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
