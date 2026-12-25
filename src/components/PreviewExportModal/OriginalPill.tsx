/** "Original löschen" under the finished sticker; afterwards it says that it is gone. */
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { Check, Trash } from '../../icons';
import { barIn, barOut, IconSwap, PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Text } from '../ui/Text';
import { PILL_HEIGHT } from './saveFlowLayout';

interface OriginalPillProps {
  top: number;
  deleted: boolean;
  onDelete: () => void;
}

export function OriginalPill({ top, deleted, onDelete }: OriginalPillProps) {
  const { colors } = useTheme();
  const color = deleted ? colors.textSecondary : colors.textPrimary;
  return (
    <Animated.View pointerEvents="box-none" entering={barIn} exiting={barOut} style={[styles.place, { top }]}>
      <PressableScale
        onPress={onDelete}
        disabled={deleted}
        accessibilityRole={deleted ? 'text' : 'button'}
        style={[styles.pill, { backgroundColor: colors.card }]}
      >
        <IconSwap iconKey={deleted} effect="pop">
          {deleted ? <Check size={17} color={color} weight="bold" /> : <Trash size={17} color={color} weight="bold" />}
        </IconSwap>
        <Text style={[styles.label, { color }]}>{deleted ? 'Original gelöscht' : 'Original löschen'}</Text>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    height: PILL_HEIGHT,
    borderRadius: Radii.pill,
    paddingHorizontal: Space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.body },
});
