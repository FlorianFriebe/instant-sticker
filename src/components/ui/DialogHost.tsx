/** Draws the dialogs that showDialog / showError / showInfo ask for (mounted once in App). */
import { useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { CheckCircle, Info, Question, SpeakerHigh, Warning } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { Button } from './Button';
import { DialogCard } from './DialogCard';
import { Text } from './Text';
import { closeDialog, currentDialog, subscribeDialogs, type DialogTone, type ShownDialog } from './appDialog';

const ICON = 64;
const GLYPH = 30;

/** One host for every app dialog: the card with a round icon, title, text and the app's buttons. */
export function DialogHost() {
  const { colors } = useTheme();
  const dialog = useSyncExternalStore(subscribeDialogs, currentDialog);
  // While a dialog fades out its text stays, so the card does not go blank mid-animation.
  const [last, setLast] = useState<ShownDialog | null>(dialog);
  if (dialog && dialog !== last) setLast(dialog);
  const shown = dialog ?? last;

  const tones: Record<DialogTone, { surface: string; color: string; Icon: typeof Info }> = {
    sound: { surface: colors.accentSurface, color: colors.accent, Icon: SpeakerHigh },
    info: { surface: colors.accentSurface, color: colors.accent, Icon: Info },
    question: { surface: colors.accentSurface, color: colors.accent, Icon: Question },
    success: { surface: colors.successSurface, color: colors.success, Icon: CheckCircle },
    error: { surface: colors.dangerSurface, color: colors.danger, Icon: Warning },
  };
  const tone = tones[shown?.tone ?? 'info'];
  // Back closes like the grey button would (or the only one).
  const backButton = shown?.buttons.find((b) => b.kind === 'secondary') ?? (shown?.buttons.length === 1 ? shown.buttons[0] : undefined);

  return (
    <DialogCard visible={dialog !== null} onRequestClose={() => shown && closeDialog(shown.id, backButton)}>
      {shown ? (
        <>
          <View style={[styles.icon, { backgroundColor: tone.surface }]}>
            <tone.Icon size={GLYPH} color={tone.color} weight="bold" />
          </View>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>{shown.title}</Text>
          {shown.message ? <Text style={[styles.text, { color: colors.textSecondary }]}>{shown.message}</Text> : null}
          <View style={styles.actions}>
            {shown.buttons.map((b) => (
              <Button
                key={b.label}
                label={b.label}
                variant={b.kind ?? 'primary'}
                onPress={() => closeDialog(shown.id, b)}
              />
            ))}
          </View>
        </>
      ) : null}
    </DialogCard>
  );
}

const styles = StyleSheet.create({
  icon: { width: ICON, height: ICON, borderRadius: Radii.pill, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title, textAlign: 'center' },
  text: { fontFamily: Fonts.regular, fontSize: FontSize.md, lineHeight: FontSize.md * 1.45, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: Space.sm, marginTop: Space.xs },
});
