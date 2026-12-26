/**
 * Sheet of the colour row: "Eigene Farbe" (any colour for the current choice) or
 * "Farbfeld ändern" (replace one of the user's own colour squares, kept in the app).
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../ui/Text';
import { useTheme } from '../../../ThemeContext';
import { Control, Fonts, FontSize, Radii, Space } from '../../../theme';
import { BottomSheet, Button, SheetModal } from '../../ui';
import { ColorPicker } from './ColorPicker';
import { normalizeHex } from './colorMath';

interface ColorSheetProps {
  visible: boolean;
  title: string;
  /** Colour the picker starts from and the hex field shows. */
  value: string;
  onChange: (hex: string) => void;
  /** A colour was settled on (drag ended, hex typed, "Fertig"). */
  onCommit: (hex: string) => void;
  onClose: () => void;
  recent: string[];
  id: string;
  /** "Standardfarben": puts every square back (only when changing a square). */
  onReset?: () => void;
}

const HEX_WIDTH = 118;
const RECENT_SHOWN = 3;

/** Colour field, hex code, recent colours and "Fertig" (plus "Standardfarben" for a square). */
export function ColorSheet({ visible, title, value, onChange, onCommit, onClose, recent, id, onReset }: ColorSheetProps) {
  const { colors } = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <BottomSheet onDismiss={onClose} style={styles.sheet}>
        <View style={styles.head}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <View style={[styles.hex, { backgroundColor: colors.control }]}>
            <Text style={[styles.hash, { color: colors.textSecondary }]}>#</Text>
            <TextInput
              value={draft ?? value.replace('#', '')}
              placeholder="FFFFFF"
              placeholderTextColor={colors.textSecondary}
              onChangeText={(t) => {
                setDraft(t);
                const hex = normalizeHex(t);
                if (hex) onChange(hex);
              }}
              onEndEditing={() => {
                const hex = normalizeHex(draft ?? '');
                setDraft(null);
                if (hex) onCommit(hex);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
              accessibilityLabel="Hex-Farbcode"
              style={[styles.hexInput, { color: colors.textPrimary }]}
            />
          </View>
        </View>
        {visible ? (
          <ColorPicker
            id={`${id}-picker`}
            value={value}
            onChange={onChange}
            onCommit={onCommit}
            recent={recent.slice(0, RECENT_SHOWN)}
          />
        ) : null}
        <View style={styles.buttons}>
          {onReset ? <Button label="Standardfarben" variant="secondary" onPress={onReset} style={styles.grow} /> : null}
          <Button
            label="Fertig"
            style={styles.grow}
            onPress={() => {
              onCommit(value);
              onClose();
            }}
          />
        </View>
      </BottomSheet>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: Space.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.xl },
  hex: {
    width: HEX_WIDTH,
    height: Control.height,
    borderRadius: Radii.control,
    paddingHorizontal: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
  },
  hash: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  hexInput: { flex: 1, padding: 0, fontFamily: Fonts.semibold, fontSize: FontSize.md },
  buttons: { flexDirection: 'row', gap: Space.sm },
  grow: { flex: 1 },
});
