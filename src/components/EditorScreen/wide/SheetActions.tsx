/**
 * Tablet upright: undo / redo at the bottom left and "Weiter" at the bottom right of the wide
 * sheet, where the thumbs hold the device (mirrored for left-handers).
 */
import { StyleSheet, View } from 'react-native';
import { ArrowArcLeft, ArrowArcRight } from '../../../icons';
import { PressableScale } from '../../../motion';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, WideControl } from '../../../theme';
import { EditorButton } from '../../ui';
import { Text } from '../../ui/Text';

interface SheetActionsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDone: () => void;
  mirrored: boolean;
}

export function SheetActions({ canUndo, canRedo, onUndo, onRedo, onDone, mirrored }: SheetActionsProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, mirrored && styles.mirrored]}>
      <EditorButton
        square
        grow={false}
        disabled={!canUndo}
        onPress={onUndo}
        accessibilityLabel="Rückgängig"
        icon={(c) => <ArrowArcLeft size={20} color={c} weight="bold" />}
      />
      <EditorButton
        square
        grow={false}
        disabled={!canRedo}
        onPress={onRedo}
        accessibilityLabel="Wiederholen"
        icon={(c) => <ArrowArcRight size={20} color={c} weight="bold" />}
      />
      <View style={styles.spacer} />
      <PressableScale
        onPress={onDone}
        accessibilityRole="button"
        style={[styles.done, { backgroundColor: colors.accent }]}
      >
        <Text style={[styles.doneText, { color: colors.accentOn }]}>Weiter</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingTop: Space.md },
  mirrored: { flexDirection: 'row-reverse' },
  spacer: { flex: 1 },
  done: {
    height: WideControl.height + Space.xs,
    paddingHorizontal: Space.xl + Space.sm,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: Fonts.bold, fontSize: FontSize.xl },
});
