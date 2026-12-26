/** Big card at the top of the "Sticker-Magnet" page: on/off with one tap, orange while it listens. */
import { StyleSheet, View } from 'react-native';
import { PressableScale, toggleHaptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { StickerFangIcon } from '../ui';
import { Text } from '../ui/Text';
import { SettingsToggleTrack } from './SettingsSection';

interface MagnetCardProps {
  on: boolean;
  onToggle: () => void;
}

export function MagnetCard({ on, onToggle }: MagnetCardProps) {
  const { colors } = useTheme();
  const fg = colors.textPrimary;
  return (
    <PressableScale
      onPress={() => {
        toggleHaptic(!on);
        onToggle();
      }}
      accessibilityRole="switch"
      accessibilityLabel="Sticker-Magnet"
      accessibilityState={{ checked: on }}
      style={[styles.card, { backgroundColor: colors.card }]}
    >
      <StickerFangIcon size={26} color={fg} variant={on ? 'filled' : 'outline'} />
      <View style={styles.texts}>
        <Text style={[styles.title, { color: fg }]}>{on ? 'Sticker-Magnet an' : 'Sticker-Magnet aus'}</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {on ? 'Neue Screenshots warten auf der Startseite' : 'Tippen, damit neue Screenshots Sticker werden'}
        </Text>
      </View>
      <SettingsToggleTrack value={on} />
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
});
