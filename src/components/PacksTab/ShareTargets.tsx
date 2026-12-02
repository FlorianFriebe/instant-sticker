import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DotsThree, TelegramLogo, WhatsappLogo } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { ShareTarget } from '../../types';

interface ShareTargetsProps {
  value: ShareTarget;
  onChange: (t: ShareTarget) => void;
  /** Installed direct targets; the others are dimmed and fall back to the share sheet. */
  installed: ShareTarget[];
}

/** "SENDEN AN" row: WhatsApp, Telegram, Mehr. */
export const ShareTargets: React.FC<ShareTargetsProps> = ({ value, onChange, installed }) => {
  const { colors } = useTheme();
  const targets: { value: ShareTarget; label: string; icon: React.ReactNode }[] = [
    { value: 'whatsapp', label: 'WhatsApp', icon: <WhatsappLogo size={24} color={colors.textPrimary} /> },
    { value: 'telegram', label: 'Telegram', icon: <TelegramLogo size={24} color={colors.textPrimary} /> },
    { value: 'more', label: 'Mehr', icon: <DotsThree size={24} color={colors.textPrimary} weight="bold" /> },
  ];
  return (
    <View style={styles.targets}>
      {targets.map((t) => {
        const on = t.value === value;
        const available = t.value === 'more' || installed.includes(t.value);
        return (
          <Pressable
            key={t.value}
            onPress={() => onChange(t.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[
              styles.target,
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
  targets: { flexDirection: 'row', gap: Space.sm },
  target: {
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
