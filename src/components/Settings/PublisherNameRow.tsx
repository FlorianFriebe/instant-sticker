/** "Dein Name": text field for the creator name WhatsApp shows under every pack. */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Text';
import { UserCircle } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { DEFAULT_PUBLISHER, PUBLISHER_MAX_LENGTH } from './settingsLogic';

interface PublisherNameRowProps {
  /** Saved name; null = WhatsApp shows "Instant Sticker". */
  name: string | null;
  onSave: (raw: string) => void;
}

export const PublisherNameRow: React.FC<PublisherNameRowProps> = ({ name, onSave }) => {
  const { colors } = useTheme();
  // The parent keys this row by the saved name, so a name loaded later starts a fresh field.
  const [draft, setDraft] = useState(name ?? '');
  const commit = () => {
    if (draft.trim() !== (name ?? '')) onSave(draft);
  };

  return (
    <View style={styles.row}>
      <View style={[styles.icon, { backgroundColor: colors.segment }]}>
        <UserCircle size={18} color={colors.textPrimary} weight="bold" />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Dein Name</Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          Steht in WhatsApp unter jedem Pack. Leer lassen für „{DEFAULT_PUBLISHER}“.
        </Text>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onBlur={commit}
          onSubmitEditing={commit}
          placeholder={DEFAULT_PUBLISHER}
          placeholderTextColor={colors.textSecondary}
          maxLength={PUBLISHER_MAX_LENGTH}
          returnKeyType="done"
          autoCapitalize="words"
          accessibilityLabel="Dein Name"
          style={[styles.input, { backgroundColor: colors.segment, color: colors.textPrimary }]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Space.md,
    paddingVertical: Space.md,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: Space.xxs,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  sub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.35,
  },
  input: {
    height: 44,
    marginTop: Space.sm,
    borderRadius: Radii.md,
    paddingHorizontal: Space.md,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
});
