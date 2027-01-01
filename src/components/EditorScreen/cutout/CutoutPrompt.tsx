/** Explains how to unlock the edge controls and cuts the subject out. */
import { StyleSheet, View } from 'react-native';
import { Sparkle, UserFocus } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, ToolGrid } from '../../../theme';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { useToolCards } from '../../ui/controlSize';

interface CutoutPromptProps {
  busy: boolean;
  /** Nothing was found: it has to be drawn under "Motiv". */
  none?: boolean;
  onCut: () => void;
}

export function CutoutPrompt({ busy, none = false, onCut }: CutoutPromptProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  return (
    <View style={[styles.card, cards && styles.wide, { backgroundColor: colors.control }]}>
      <UserFocus size={24} color={colors.accent} weight="bold" />
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Erst das Motiv ausschneiden</Text>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        {none ? 'Kein Motiv erkannt. Kreise es unter „Motiv“ selbst ein.' : 'Dann stellst du hier den Rand und den Hintergrund ein.'}
      </Text>
      <EditorButton
        grow={false}
        selected
        disabled={busy || none}
        label={busy ? 'Motiv wird gesucht …' : 'Motiv ausschneiden'}
        icon={(c) => <Sparkle size={15} color={c} weight="bold" />}
        onPress={onCut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: ToolGrid.bodyHeight, borderRadius: Radii.control, alignItems: 'center', justifyContent: 'center', gap: Space.xs, paddingHorizontal: Space.sm },
  wide: { flex: 1, height: undefined },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.body },
  hint: { fontFamily: Fonts.regular, fontSize: FontSize.sm, textAlign: 'center' },
});
