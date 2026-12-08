import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { Text } from './ui/Text';
import { ChatCircle, DownloadSimple } from '../icons';
import { openWhatsAppStore } from '../openWhatsAppStore';
import { useTheme } from '../ThemeContext';
import { Colors, ContentLayout, Fonts, FontSize, Radii, Space } from '../theme';
import { Button } from './ui';

interface WhatsAppMissingDialogProps {
  visible: boolean;
  onClose: () => void;
}

/** "WhatsApp nicht gefunden": the sticker is saved in the app; offer the Play Store. */
export const WhatsAppMissingDialog: React.FC<WhatsAppMissingDialogProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.icon}>
            <ChatCircle size={30} color={colors.accent} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>WhatsApp nicht gefunden</Text>
          <Text style={[styles.text, { color: colors.textSecondary }]}>
            Dein Sticker ist sicher in der App gespeichert. Sobald WhatsApp installiert ist,
            fügst du das Pack mit einem Tipp hinzu.
          </Text>
          <View style={styles.actions}>
            <Button
              label="WhatsApp installieren"
              icon={<DownloadSimple size={20} color={colors.accentOn} weight="bold" />}
              onPress={() => {
                onClose();
                void openWhatsAppStore();
              }}
            />
            <Button label="Nur in App speichern" variant="secondary" onPress={onClose} />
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
    width: 64,
    height: 64,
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
  actions: { alignSelf: 'stretch', gap: Space.sm, marginTop: Space.sm },
});
