import { Modal, StyleSheet, View } from 'react-native';
import { Text } from './ui/Text';
import { PaperPlaneTilt, Warning } from '../icons';
import { useTheme } from '../ThemeContext';
import { ContentLayout, Fonts, FontSize, Radii, Space } from '../theme';
import { Button } from './ui';
import { useCrashLogStatus } from './useCrashLogStatus';

/**
 * After a crash, asks once on the next start whether to send the report.
 * Nothing is sent without this tap; "Nicht jetzt" keeps the report in Settings.
 */
export function CrashNoticeDialog() {
  const { colors } = useTheme();
  const { status, share, dismiss } = useCrashLogStatus(true);
  const visible = status.unseen;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => void dismiss()}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={[styles.icon, { backgroundColor: colors.accentSurface }]}>
            <Warning size={30} color={colors.accent} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
            Die App ist abgestürzt
          </Text>
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            Das tut uns leid. Ein Fehlerbericht mit Gerät, Android-Version und Fehlermeldung
            liegt auf deinem Handy. Er enthält keine Bilder oder Sticker. Du entscheidest, ob
            und an wen du ihn schickst.
          </Text>
          <View style={styles.actions}>
            <Button
              label="Bericht senden"
              icon={<PaperPlaneTilt size={20} color={colors.accentOn} weight="bold" />}
              onPress={() => void share()}
            />
            <Button label="Nicht jetzt" variant="secondary" onPress={() => void dismiss()} />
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
