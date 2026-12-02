import React from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { X } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BottomSheet, Button, SegmentedTabs, type SegmentOption } from '../ui';
import { sharedStyles } from './sharedStyles';

type PackKind = 'static' | 'animated';

const KIND_OPTIONS: SegmentOption<PackKind>[] = [
  { value: 'static', label: 'Statisch' },
  { value: 'animated', label: 'Animiert' },
];

interface CreatePackSheetProps {
  visible: boolean;
  name: string;
  onChangeName: (name: string) => void;
  animated: boolean;
  onChangeAnimated: (animated: boolean) => void;
  onSave: () => void;
  onClose: () => void;
}

/** Bottom sheet for a new pack: name + static/animated type. */
export const CreatePackSheet: React.FC<CreatePackSheetProps> = ({
  visible,
  name,
  onChangeName,
  animated,
  onChangeAnimated,
  onSave,
  onClose,
}) => {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <Pressable
          style={[styles.flex, { backgroundColor: colors.backdrop }]}
          onPress={onClose}
          accessibilityLabel="Schließen"
        />
        <BottomSheet style={styles.sheet} onDismiss={onClose}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Neues Pack</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Schließen"
              hitSlop={4}
              style={[styles.closeBtn, { backgroundColor: colors.segment }]}
            >
              <X size={16} color={colors.textPrimary} weight="bold" />
            </Pressable>
          </View>

          <TextInput
            value={name}
            onChangeText={onChangeName}
            placeholder="Pack-Name"
            placeholderTextColor={colors.textSecondary}
            maxLength={32}
            autoFocus
            style={[
              styles.input,
              { backgroundColor: colors.segment, borderColor: colors.accent, color: colors.textPrimary },
            ]}
          />

          <View style={styles.kindBlock}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Art</Text>
            <SegmentedTabs
              options={KIND_OPTIONS}
              value={animated ? 'animated' : 'static'}
              onChange={(v) => onChangeAnimated(v === 'animated')}
            />
            <Text style={[sharedStyles.hint, { color: colors.textSecondary }]}>
              WhatsApp erlaubt pro Pack nur eine Art. Bis zu 30 Sticker.
            </Text>
          </View>

          <Button label="Anlegen" onPress={onSave} disabled={!name.trim()} />
        </BottomSheet>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: {
    gap: Space.md + 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.title,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: 52,
    borderRadius: Radii.lg,
    borderWidth: 2,
    paddingHorizontal: Space.md + 2,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xl,
  },
  kindBlock: {
    gap: Space.sm,
  },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.body,
  },
});
