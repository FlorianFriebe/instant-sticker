import { useEffect } from 'react';
import { Keyboard, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { PressableScale } from '../../../motion';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import type { MemeTextStyle } from '../../../types';
import { SegmentedTabs } from '../../ui';
import { FONT_OPTIONS, SWATCH_COLORS } from '../editorOptions';

interface TextEditBarProps {
  /** Number of the text in the list (1-based), shown as placeholder. */
  number: number;
  value: string;
  onChangeText: (text: string) => void;
  textStyle: MemeTextStyle;
  onChangeTextStyle: (patch: Partial<MemeTextStyle>) => void;
  onDone: () => void;
}

const MAX_LENGTH = 120;
const SWATCH = 28;
const INPUT_MIN = Control.tallHeight;
const INPUT_MAX = 120;

/**
 * Typing bar that sits right above the keyboard: the text (Enter = line break),
 * "Fertig", and quick font and colour for the text being typed.
 */
export function TextEditBar({ number, value, onChangeText, textStyle, onChangeTextStyle, onDone }: TextEditBarProps) {
  const { colors } = useTheme();

  // Closing the keyboard with the system back button also ends typing.
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', onDone);
    return () => sub.remove();
  }, [onDone]);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.overlay} pointerEvents="box-none">
      <View style={[styles.bar, { backgroundColor: colors.sheet }]}>
        <View style={styles.inputRow}>
          <TextInput
            autoFocus
            multiline
            value={value}
            onChangeText={onChangeText}
            placeholder={`Text ${number}`}
            placeholderTextColor={colors.textSecondary}
            maxLength={MAX_LENGTH}
            style={[
              styles.input,
              { color: colors.textPrimary, backgroundColor: colors.segment, borderColor: colors.accent },
            ]}
          />
          <PressableScale
            onPress={() => {
              Keyboard.dismiss();
              onDone();
            }}
            accessibilityRole="button"
            style={[styles.done, { backgroundColor: colors.inverse }]}
          >
            <Text style={[styles.doneText, { color: colors.inverseText }]}>Fertig</Text>
          </PressableScale>
        </View>
        <SegmentedTabs
        shape="control"
          height={36}
          inactiveTone="primary"
          options={FONT_OPTIONS}
          value={textStyle.font}
          onChange={(font) => onChangeTextStyle({ font })}
        />
        <View style={styles.swatches}>
          {SWATCH_COLORS.map((c) => {
            const active = textStyle.color === c.hex;
            return (
              <PressableScale
                key={c.hex}
                onPress={() => onChangeTextStyle({ color: c.hex })}
                accessibilityRole="button"
                accessibilityLabel={`Textfarbe ${c.label}`}
                accessibilityState={{ selected: active }}
                style={styles.target}
              >
                <View style={[styles.ring, { borderColor: active ? colors.selection : 'transparent' }]}>
                  <View style={[styles.swatch, { backgroundColor: c.hex, borderColor: colors.line }]} />
                </View>
              </PressableScale>
            );
          })}
          <Text style={[styles.more, { color: colors.textSecondary }]}>Mehr Stil unter „Fertig“</Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  bar: {
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
    paddingBottom: Space.md,
    gap: Space.md,
  },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Space.sm },
  input: {
    flex: 1,
    minHeight: INPUT_MIN,
    // Caps the multi-line text field above the keyboard, not a sheet.
    // eslint-disable-next-line sheets/sheet-no-scroll
    maxHeight: INPUT_MAX,
    borderRadius: Radii.lg,
    borderWidth: 2,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
    textAlignVertical: 'top',
  },
  done: {
    height: INPUT_MIN,
    paddingHorizontal: Space.lg,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  swatches: { flexDirection: 'row', alignItems: 'center' },
  target: { width: Control.tallHeight, height: Control.tallHeight, alignItems: 'center', justifyContent: 'center' },
  ring: { borderWidth: 2, borderRadius: Radii.swatch, padding: Space.xxs },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: Radii.swatch, borderWidth: StyleSheet.hairlineWidth },
  more: { flex: 1, textAlign: 'right', fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
