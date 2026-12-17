/**
 * Pill on the canvas with one action: "Gelöscht · Rückgängig" after a layer was deleted (#308),
 * "Ecken gefüllt · Rückgängig" and "2 helle Ecken gefunden · Füllen" (#316).
 */
import { StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { ArrowCounterClockwise } from '../../../icons';
import { PressableScale } from '../../../motion';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';

interface RemovedChipProps {
  onUndo: () => void;
  /** Text before the action (default "Gelöscht"). */
  label?: string;
  /** The action (default "Rückgängig" with its arrow). */
  action?: string;
  /** Top of the picture instead of bottom right. */
  top?: boolean;
}

/** Tapping it puts the layer back at its place in the order; it goes away on its own after a few seconds. */
export function RemovedChip({ onUndo, label = 'Gelöscht', action, top = false }: RemovedChipProps) {
  return (
    <PressableScale
      onPress={onUndo}
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${action ?? 'Rückgängig'}`}
      accessibilityLiveRegion="polite"
      style={[styles.chip, top ? styles.top : styles.bottom]}
    >
      <Text style={styles.muted}>{label} ·</Text>
      {action ? null : <ArrowCounterClockwise size={14} color={Colors.white} weight="bold" />}
      <Text style={styles.text}>{action ?? 'Rückgängig'}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
  },
  bottom: { right: Space.md, bottom: Space.md },
  top: { top: Space.md, alignSelf: 'center' },
  muted: { fontFamily: Fonts.medium, fontSize: FontSize.sm, color: Colors.white, opacity: 0.75 },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
});
