import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { House } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Colors, ContentLayout, Fonts, FontSize, Radii, Space } from '../../theme';
import { Button } from '../ui';

interface DiscardDialogProps {
  visible: boolean;
  /** Leave to the main screen without saving. */
  onDiscard: () => void;
  onCancel: () => void;
  /** Line under the title; defaults to the preview's "to the main screen" text. */
  message?: string;
  /** Title; defaults to "Sticker verwerfen?". */
  title?: string;
  /** Label of the orange button; defaults to "Verwerfen". */
  discardLabel?: string;
}

const ICON = 64;

/** "Sticker verwerfen?" (or the editor's "Bearbeitung verlassen?") before leaving the preview with the home button. */
export const DiscardDialog: React.FC<DiscardDialogProps> = ({
  visible,
  onDiscard,
  onCancel,
  message = 'Du gehst zur Startseite. Der Sticker wird nicht gespeichert.',
  title = 'Sticker verwerfen?',
  discardLabel = 'Verwerfen',
}) => {
  const { colors } = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.icon}>
            <House size={30} color={colors.accent} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            {message}
          </Text>
          <View style={styles.actions}>
            <Button label={discardLabel} onPress={onDiscard} />
            <Button label="Weiter bearbeiten" variant="secondary" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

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
    width: ICON,
    height: ICON,
    borderRadius: Radii.pill,
    backgroundColor: Colors.accentSurface,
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
  actions: { alignSelf: 'stretch', gap: Space.sm, marginTop: Space.xs },
});
