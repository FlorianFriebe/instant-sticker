import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { X } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize } from '../../theme';
import type { TextSizePreset } from '../../types';
import { toolStyles } from './toolStyles';

interface TextToolsProps {
  topText: string;
  onChangeTopText: (text: string) => void;
  bottomText: string;
  onChangeBottomText: (text: string) => void;
  textSizePreset: TextSizePreset;
  onSelectTextSize: (size: TextSizePreset) => void;
}

/** Meme text (top/bottom) and S/M/L size. */
export const TextTools: React.FC<TextToolsProps> = ({
  topText,
  onChangeTopText,
  bottomText,
  onChangeBottomText,
  textSizePreset,
  onSelectTextSize,
}) => (
  <View style={styles.textPanel}>
    <View style={styles.textInputsRow}>
      <TextInput
        value={topText}
        onChangeText={onChangeTopText}
        placeholder="Text oben…"
        placeholderTextColor={Colors.textMuted}
        style={styles.textInput}
        maxLength={40}
      />
      <TextInput
        value={bottomText}
        onChangeText={onChangeBottomText}
        placeholder="Text unten…"
        placeholderTextColor={Colors.textMuted}
        style={styles.textInput}
        maxLength={40}
      />
    </View>
    <View style={styles.textSizeRow}>
      <Text style={toolStyles.subLabel}>Größe</Text>
      {(['S', 'M', 'L'] as TextSizePreset[]).map((sz) => {
        const active = textSizePreset === sz;
        return (
          <Pressable
            key={sz}
            onPress={() => onSelectTextSize(sz)}
            style={[toolStyles.chip, active && toolStyles.chipActive]}
          >
            <Text
              style={[toolStyles.chipText, active && toolStyles.chipTextActive]}
            >
              {sz}
            </Text>
          </Pressable>
        );
      })}
      {(topText.length > 0 || bottomText.length > 0) && (
        <Pressable
          onPress={() => {
            onChangeTopText('');
            onChangeBottomText('');
          }}
          style={[toolStyles.chip, { marginLeft: 'auto' }]}
        >
          <X size={13} color={Colors.textSecondary} weight="regular" />
          <Text style={toolStyles.chipText}>Leeren</Text>
        </Pressable>
      )}
    </View>
  </View>
);

const styles = StyleSheet.create({
  textPanel: {
    gap: Space.sm,
  },
  textInputsRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.bg,
    color: Colors.textPrimary,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: Space.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: FontSize.body,
  },
  textSizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
