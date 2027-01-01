import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { DotsThree, DownloadSimple, TelegramLogo, WhatsappLogo } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { ShareDestination } from '../../types';

interface ShareDestinationsProps {
  value: ShareDestination;
  onChange: (d: ShareDestination) => void;
  /** Installed direct targets; the others are dimmed and fall back to the system share sheet. */
  installed: ShareDestination[];
}

/** "Wohin" row: WhatsApp, Telegram, Galerie, Andere. */
export const ShareDestinations: React.FC<ShareDestinationsProps> = ({ value, onChange, installed }) => {
  const { colors } = useTheme();
  const items: { value: ShareDestination; label: string; icon: (color: string) => React.ReactNode }[] = [
    { value: 'whatsapp', label: 'WhatsApp', icon: (c) => <WhatsappLogo size={24} color={c} weight="bold" /> },
    { value: 'telegram', label: 'Telegram', icon: (c) => <TelegramLogo size={24} color={c} weight="bold" /> },
    { value: 'gallery', label: 'Galerie', icon: (c) => <DownloadSimple size={24} color={c} weight="bold" /> },
    { value: 'more', label: 'Andere', icon: (c) => <DotsThree size={24} color={c} weight="bold" /> },
  ];
  return (
    <View style={styles.row}>
      {items.map((t) => {
        const on = t.value === value;
        const face = on ? colors.controlOnText : colors.textPrimary;
        const available = t.value === 'more' || t.value === 'gallery' || installed.includes(t.value);
        return (
          <Pressable
            key={t.value}
            onPress={() => {
              onChange(t.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[
              styles.item,
              { backgroundColor: on ? colors.controlOn : colors.segment },
              !available && styles.dim,
            ]}
          >
            {t.icon(face)}
            <Text style={[styles.label, { color: face }]}>{t.label}</Text>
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
  },
  dim: { opacity: 0.45 },
  label: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
