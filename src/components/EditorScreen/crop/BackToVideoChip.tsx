import { StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { FilmStrip } from '../../../icons';
import { PressableScale } from '../../../motion';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';

interface BackToVideoChipProps {
  onPress: () => void;
}

/** Pill on the canvas after "Als Standbild": back to the whole video or GIF. */
export function BackToVideoChip({ onPress }: BackToVideoChipProps) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" style={styles.chip}>
      <FilmStrip size={16} color={Colors.white} weight="bold" />
      <Text style={styles.text}>Zurück zum Video</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    left: Space.md,
    bottom: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
  },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
});
