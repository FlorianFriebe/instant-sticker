import { StyleSheet, View } from 'react-native';
import { Text } from './ui/Text';
import { Sparkle } from '../icons';
import { useTheme } from '../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../theme';
import { Button } from './ui';
import { DialogCard } from './ui/DialogCard';

interface WhatsNewDialogProps {
  /** Bullets to show; null hides the dialog. */
  items: string[] | null;
  /** Installed version name for the title, if known. */
  versionName: string | null;
  onClose: () => void;
}

/** "Neu in Version …": a short bullet list, shown once after an update. */
export function WhatsNewDialog({ items, versionName, onClose }: WhatsNewDialogProps) {
  const { colors } = useTheme();

  return (
    <DialogCard visible={items !== null} onRequestClose={onClose}>
      <View style={[styles.icon, { backgroundColor: colors.accentSurface }]}>
        <Sparkle size={30} color={colors.accent} weight="fill" />
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
        {versionName ? `Neu in Version ${versionName}` : 'Neu in dieser Version'}
      </Text>
      <View style={styles.list}>
        {items?.map((item) => (
          <View key={item} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: colors.accent }]} />
            <Text style={[styles.item, { color: colors.textSecondary }]}>{item}</Text>
          </View>
        ))}
      </View>
      <View style={styles.actions}>
        <Button label="Alles klar" onPress={onClose} />
      </View>
    </DialogCard>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 64,
    height: 64,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title, textAlign: 'center' },
  list: { alignSelf: 'stretch', gap: Space.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.sm + Space.xs },
  dot: {
    width: 6,
    height: 6,
    borderRadius: Radii.pill,
    marginTop: FontSize.md * 0.6,
  },
  item: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    lineHeight: FontSize.md * 1.45,
  },
  actions: { alignSelf: 'stretch', marginTop: Space.xs + 2 },
});
