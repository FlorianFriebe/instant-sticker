import { StyleSheet, View } from 'react-native';
import { Text } from './ui/Text';
import { ArrowCircleUp, DownloadSimple } from '../icons';
import { useTheme } from '../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../theme';
import type { LatestRelease } from '../app/updateLogic';
import { Button } from './ui';
import { DialogCard } from './ui/DialogCard';

interface UpdateDialogProps {
  offer: LatestRelease | null;
  /** Installed version name, shown for comparison. */
  installedName: string | null;
  onDownload: () => void;
  onLater: () => void;
}

/** "Neue Version da": opens the APK download from GitHub; "Später" waits for the next version. */
export function UpdateDialog({ offer, installedName, onDownload, onLater }: UpdateDialogProps) {
  const { colors } = useTheme();

  return (
    <DialogCard visible={offer !== null} onRequestClose={onLater}>
      <View style={[styles.icon, { backgroundColor: colors.accentSurface }]}>
        <ArrowCircleUp size={30} color={colors.accent} weight="bold" />
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
        Neue Version da
      </Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        Version {offer?.name} ist fertig
        {installedName ? `, du hast ${installedName}` : ''}. Nach dem Laden die Datei öffnen
        und installieren, deine Packs bleiben erhalten.
      </Text>
      <View style={styles.actions}>
        <Button
          label="Update laden"
          icon={<DownloadSimple size={20} color={colors.accentOn} weight="bold" />}
          onPress={onDownload}
        />
        <Button label="Später" variant="secondary" onPress={onLater} />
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
  text: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    lineHeight: FontSize.md * 1.45,
    textAlign: 'center',
  },
  actions: { alignSelf: 'stretch', gap: Space.sm, marginTop: Space.xs + 2 },
});
