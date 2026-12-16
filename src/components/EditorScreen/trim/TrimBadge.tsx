import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { Colors, Fonts, FontSize, Radii, Space } from '../../../theme';

interface TrimBadgeProps {
  label: string;
  announce?: boolean;
}

/** Small pill on the canvas showing the trimmed range or the current frame. */
export function TrimBadge({ label, announce = false }: TrimBadgeProps) {
  return (
    <View pointerEvents="none" style={styles.badge}>
      <Text accessibilityLiveRegion={announce ? 'polite' : 'none'} style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    left: Space.md,
    bottom: Space.md,
    maxWidth: '90%',
    paddingHorizontal: Space.md,
    paddingVertical: Space.xs,
    borderRadius: Radii.pill,
    backgroundColor: Colors.overlay,
  },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, color: Colors.white },
});
