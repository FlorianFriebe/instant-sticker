/** Pill on the canvas right after a layer was deleted with its ✕ (#308): "Gelöscht · Rückgängig". */
import { StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowCounterClockwise } from '../../../icons';
import { PressableScale } from '../../../motion';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';

interface RemovedChipProps {
  onUndo: () => void;
}

/** Tapping it puts the layer back at its place in the order; it goes away on its own after a few seconds. */
export function RemovedChip({ onUndo }: RemovedChipProps) {
  return (
    <PressableScale
      onPress={onUndo}
      accessibilityRole="button"
      accessibilityLabel="Gelöscht. Rückgängig"
      accessibilityLiveRegion="polite"
      style={styles.chip}
    >
      <Text style={styles.muted}>Gelöscht ·</Text>
      <ArrowCounterClockwise size={14} color={Colors.white} weight="bold" />
      <Text style={styles.text}>Rückgängig</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    right: Space.md,
    bottom: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
  },
  muted: { fontFamily: Fonts.medium, fontSize: FontSize.sm, color: Colors.white, opacity: 0.75 },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
});
