import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';

interface TrimBadgeProps {
  label: string;
}

/** Small pill on the canvas showing the trimmed range or the current frame. */
export function TrimBadge({ label }: TrimBadgeProps) {
  return (
    <View pointerEvents="none" style={styles.badge}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    left: Space.md,
    bottom: Space.md,
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
  },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
});
