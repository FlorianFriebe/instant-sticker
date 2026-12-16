import { StyleSheet, View } from 'react-native';
import { Text } from '../../ui/Text';
import { Colors, Control, Fonts, FontSize, Radii, Space } from '../../../theme';

interface TrimBadgeProps {
  label: string;
  announce?: boolean;
  aboveControls?: boolean;
}

/** Small pill on the canvas showing the trimmed range or the current frame. */
export function TrimBadge({ label, announce = false, aboveControls = false }: TrimBadgeProps) {
  return (
    <View pointerEvents="none" style={[styles.badge, aboveControls && styles.aboveControls]}>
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
  aboveControls: { bottom: Space.md + Control.height },
});
