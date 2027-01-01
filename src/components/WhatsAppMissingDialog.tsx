import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './ui/Text';
import { ChatCircle, DownloadSimple } from '../icons';
import { openWhatsAppStore } from '../openWhatsAppStore';
import { useTheme } from '../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../theme';
import { Button } from './ui';
import { DialogCard } from './ui/DialogCard';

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
    <DialogCard visible={visible} onRequestClose={onClose}>
      <View style={[styles.icon, { backgroundColor: colors.accentSurface }]}>
        <ChatCircle size={30} color={colors.accent} weight="bold" />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>WhatsApp nicht gefunden</Text>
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
    </DialogCard>
  );
};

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
  actions: { alignSelf: 'stretch', gap: Space.sm, marginTop: Space.sm },
});
