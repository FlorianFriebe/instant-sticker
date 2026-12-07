import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../../theme';
import { hexToPicker, normalizeHex, pickerToHex } from './colorMath';
import { GradientSlider } from './GradientSlider';

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  /** Called when a drag ends or a hex is typed, to remember the colour. */
  onCommit: (hex: string) => void;
  recent: string[];
  id: string;
}

const HUE_STOPS = ['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'];

/** "Eigene" colour: hue and shade sliders, hex field and recently used colours. */
export function ColorPicker({ value, onChange, onCommit, recent, id }: ColorPickerProps) {
  const { colors } = useTheme();
  const [{ hue, shade }, setModel] = useState(() => hexToPicker(value));
  const [draft, setDraft] = useState<string | null>(null);

  const apply = (nextHue: number, nextShade: number) => {
    setModel({ hue: nextHue, shade: nextShade });
    setDraft(null);
    onChange(pickerToHex(nextHue, nextShade));
  };
  const pure = pickerToHex(hue, 0.5);

  return (
    <View style={[styles.card, { borderColor: colors.accent, backgroundColor: colors.card }]}>
      <GradientSlider
        id={`${id}-hue`}
        value={hue / 360}
        stops={HUE_STOPS}
        thumbColor={pure}
        onChange={(v) => apply(v * 360, shade)}
        onChangeEnd={() => onCommit(value)}
        accessibilityLabel="Farbton"
      />
      <GradientSlider
        id={`${id}-shade`}
        value={shade}
        stops={['#FFFFFF', pure, '#000000']}
        thumbColor={value}
        onChange={(v) => apply(hue, v)}
        onChangeEnd={() => onCommit(value)}
        accessibilityLabel="Helligkeit"
      />
      <View style={styles.row}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Hex</Text>
        <TextInput
          value={draft ?? value}
          onChangeText={(t) => {
            setDraft(t);
            const hex = normalizeHex(t);
            if (hex) {
              setModel(hexToPicker(hex));
              onChange(hex);
            }
          }}
          onEndEditing={() => {
            const hex = normalizeHex(draft ?? value);
            setDraft(null);
            if (hex) onCommit(hex);
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={7}
          style={[styles.hex, { color: colors.textPrimary, backgroundColor: colors.segment }]}
        />
        {recent.length > 0 ? (
          <>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Zuletzt</Text>
            {recent.map((c) => (
              <Pressable
                key={c}
                onPress={() => {
                  setModel(hexToPicker(c));
                  onChange(c);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Farbe ${c}`}
                style={[styles.recent, { backgroundColor: c, borderColor: colors.line }]}
              />
            ))}
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 2,
    borderRadius: Radii.lg,
    padding: Space.md,
    gap: Space.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  label: { fontFamily: Fonts.medium, fontSize: FontSize.xs },
  hex: {
    flex: 1,
    height: 36,
    borderRadius: Radii.md,
    paddingHorizontal: Space.md,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.body,
  },
  recent: { width: 24, height: 24, borderRadius: Radii.pill, borderWidth: StyleSheet.hairlineWidth },
});
