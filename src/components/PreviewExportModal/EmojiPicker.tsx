import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, FontSize } from '../../theme';
import { formStyles } from './formStyles';

const EMOJIS = ['😂', '💀', '😭', '🔥', '❤️', '👀'];

interface EmojiPickerProps {
  selectedEmoji: string;
  onSelectEmoji: (emoji: string) => void;
}

/** Emoji tag that WhatsApp uses for sticker search. */
export const EmojiPicker: React.FC<EmojiPickerProps> = ({
  selectedEmoji,
  onSelectEmoji,
}) => (
  <View style={styles.emojiRowWrap}>
    <Text style={formStyles.label}>Emoji-Tag</Text>
    <View style={styles.emojiRow}>
      {EMOJIS.map((em) => {
        const active = selectedEmoji === em;
        return (
          <Pressable
            key={em}
            onPress={() => onSelectEmoji(em)}
            style={[styles.emojiBtn, active && styles.emojiBtnActive]}
          >
            <Text style={styles.emojiChar}>{em}</Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);

const styles = StyleSheet.create({
  emojiRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emojiRow: {
    flexDirection: 'row',
    gap: 6,
  },
  emojiBtn: {
    width: 34,
    height: 34,
    borderRadius: Radii.sm,
    backgroundColor: Colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  emojiBtnActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentSurface,
  },
  emojiChar: {
    fontSize: FontSize.xl,
  },
});
