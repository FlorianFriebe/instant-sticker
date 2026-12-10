/** Big card at the top of the "Sticker-Magnet" page: on/off with one tap, orange while it listens. */
import { StyleSheet, View } from 'react-native';
import { PressableScale, toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Brand, Fonts, FontSize, Radii, Space } from '../../theme';
import { StickerFangIcon } from '../ui';
import { Text } from '../ui/Text';

interface MagnetCardProps {
  on: boolean;
  onToggle: () => void;
}

export function MagnetCard({ on, onToggle }: MagnetCardProps) {
  const { colors } = useTheme();
  const fg = on ? Brand.white : colors.textPrimary;
  return (
    <PressableScale
      onPress={() => {
        toggleHaptic(!on);
        onToggle();
      }}
      accessibilityRole="switch"
      accessibilityLabel="Sticker-Magnet"
      accessibilityState={{ checked: on }}
      style={[styles.card, { backgroundColor: on ? colors.accent : colors.card }]}
    >
      <StickerFangIcon size={26} color={fg} variant={on ? 'filled' : 'outline'} />
      <View style={styles.texts}>
        <Text style={[styles.title, { color: fg }]}>{on ? 'Sticker-Magnet an' : 'Sticker-Magnet aus'}</Text>
        <Text style={[styles.sub, { color: on ? Brand.white : colors.textSecondary }]}>
          {on ? 'Neue Screenshots landen in deiner Inbox' : 'Tippen, damit neue Screenshots Sticker werden'}
        </Text>
      </View>
      <View style={[styles.pill, { backgroundColor: on ? Brand.white : colors.accent }]}>
        <Text style={[styles.pillText, { color: on ? colors.accent : Brand.white }]}>{on ? 'Aus' : 'An'}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.lg,
    borderRadius: Radii.xl,
  },
  texts: { flex: 1, minWidth: 0, gap: Space.xxs },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.lg },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
  pill: { paddingVertical: Space.xs + 1, paddingHorizontal: Space.md, borderRadius: Radii.pill },
  pillText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
});
