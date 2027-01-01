import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { ArrowClockwise, PaperPlaneTilt, SmileySad } from '../../icons';
import { CrashLogBridge } from '../../native/crashLog';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Button, buttonsColumn } from '../ui';

interface ErrorFallbackProps {
  onRetry: () => void;
}

/** Full screen shown by ErrorBoundary instead of a blank app. */
export function ErrorFallback({ onRetry }: ErrorFallbackProps) {
  const { colors } = useTheme();
  const [shareFailed, setShareFailed] = useState(false);
  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <View style={[styles.icon, { backgroundColor: colors.accentSurface }]}>
        <SmileySad size={34} color={colors.accent} weight="bold" />
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">
        Da ist etwas schiefgelaufen
      </Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        Deine Packs und Sticker sind sicher gespeichert. Versuch es nochmal. Wenn der Fehler
        bleibt, hilft ein Fehlerbericht beim Beheben.
      </Text>
      {shareFailed ? (
        <Text style={[styles.text, { color: colors.danger }]}>
          Der Bericht konnte nicht geöffnet werden.
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Button
          label="Nochmal versuchen"
          icon={<ArrowClockwise size={20} color={colors.accentOn} weight="bold" />}
          onPress={onRetry}
        />
        <Button
          label="Fehlerbericht senden"
          variant="secondary"
          icon={<PaperPlaneTilt size={20} color={colors.textPrimary} weight="bold" />}
          onPress={() => {
            CrashLogBridge.share().then(
              (ok) => setShareFailed(!ok),
              () => setShareFailed(true)
            );
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Space.xl,
    gap: Space.md,
  },
  icon: {
    width: 72,
    height: 72,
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
  actions: { ...buttonsColumn, gap: Space.sm, marginTop: Space.sm },
});
