import { Modal, StyleSheet, View } from 'react-native';
import { Text } from './ui/Text';
import { ArrowCircleUp, DownloadSimple } from '../icons';
import { useTheme } from '../ThemeContext';
import { ContentLayout, Fonts, FontSize, Radii, Space } from '../theme';
import type { LatestRelease } from '../app/updateLogic';
import { Button } from './ui';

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
    <Modal
      visible={offer !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onLater}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={[styles.icon, { backgroundColor: colors.accentSurface }]}>
            <ArrowCircleUp size={30} color={colors.accent} />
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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', paddingHorizontal: Space.xl },
  card: {
    // Tablets: no wider than a sheet, centred.
    width: '100%',
    maxWidth: ContentLayout.dialogMaxWidth,
    alignSelf: 'center',
    paddingTop: Space.xl,
    paddingHorizontal: Space.lg + Space.xs,
    paddingBottom: Space.lg + Space.xs,
    borderRadius: Radii.sheet + 2,
    alignItems: 'center',
    gap: Space.md,
  },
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
