/** One-time hint at the top of the crop canvas (#299, HA): a tap into the picture finds the frame. */
import { StyleSheet, View } from 'react-native';
import { HandTap } from '../../../icons';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';
import { Text } from '../../ui/Text';

const ICON = 15;

export function TapHintChip() {
  return (
    <View pointerEvents="none" style={styles.chip}>
      <HandTap size={ICON} color={Colors.white} weight="bold" />
      <Text style={styles.text}>Tippen = Rahmen finden</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    top: Space.md,
    right: Space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
  },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
});
