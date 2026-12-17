/** Explains how to unlock the edge controls and starts automatic subject selection. */
import { StyleSheet, View } from 'react-native';
import { Sparkle, UserFocus } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, ToolGrid } from '../../../theme';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';
import { useToolCards } from '../../ui/controlSize';

interface CutoutPromptProps {
  busy: boolean;
  onRecognize: () => void;
}

export function CutoutPrompt({ busy, onRecognize }: CutoutPromptProps) {
  const { colors } = useTheme();
  const cards = useToolCards();
  return (
    <View style={[styles.card, cards && styles.wide, { backgroundColor: colors.control }]}>
      <UserFocus size={24} color={colors.accent} />
      <Text style={[styles.title, { color: colors.textPrimary }]}>Erst das Motiv wählen</Text>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Dann kannst du hier den Rand und den Hintergrund einstellen.
      </Text>
      <EditorButton
        grow={false}
        selected
        disabled={busy}
        label={busy ? 'Motiv wird erkannt …' : 'Motiv erkennen'}
        icon={(c) => <Sparkle size={15} color={c} weight="fill" />}
        onPress={onRecognize}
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
