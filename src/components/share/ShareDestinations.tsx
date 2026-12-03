import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DotsThree, DownloadSimple, TelegramLogo, WhatsappLogo } from 'phosphor-react-native';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { ShareDestination } from '../../types';

interface ShareDestinationsProps {
  value: ShareDestination;
  onChange: (d: ShareDestination) => void;
  /** Installed direct targets; the others are dimmed and fall back to the system share sheet. */
  installed: ShareDestination[];
}

/** "SENDEN AN" row: WhatsApp, Telegram, Galerie, Mehr. */
export const ShareDestinations: React.FC<ShareDestinationsProps> = ({ value, onChange, installed }) => {
  const { colors } = useTheme();
  const icon = colors.textPrimary;
  const items: { value: ShareDestination; label: string; icon: React.ReactNode }[] = [
    { value: 'whatsapp', label: 'WhatsApp', icon: <WhatsappLogo size={24} color={icon} /> },
    { value: 'telegram', label: 'Telegram', icon: <TelegramLogo size={24} color={icon} /> },
    { value: 'gallery', label: 'Galerie', icon: <DownloadSimple size={24} color={icon} /> },
    { value: 'more', label: 'Mehr', icon: <DotsThree size={24} color={icon} weight="bold" /> },
  ];
  return (
    <View style={styles.row}>
      {items.map((t) => {
        const on = t.value === value;
        const available = t.value === 'more' || t.value === 'gallery' || installed.includes(t.value);
        return (
          <Pressable
            key={t.value}
            onPress={() => {
              if (!on) haptic('select');
              onChange(t.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[
              styles.item,
              { backgroundColor: colors.segment, borderColor: on ? colors.accent : 'transparent' },
              !available && styles.dim,
            ]}
          >
            {t.icon}
            <Text style={[styles.label, { color: colors.textPrimary }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Space.sm },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: Space.xs,
    paddingVertical: Space.md,
    borderRadius: Radii.lg,
    borderWidth: 2,
  },
  dim: { opacity: 0.45 },
  label: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
