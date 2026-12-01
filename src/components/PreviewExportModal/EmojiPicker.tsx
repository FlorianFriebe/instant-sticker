import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';

const EMOJIS = ['😂', '💀', '😭', '🔥', '❤️', '👀'];

interface EmojiPickerProps {
  selectedEmoji: string;
  onSelectEmoji: (emoji: string) => void;
}

/** Emoji tag that WhatsApp uses for sticker search. */
export const EmojiPicker: React.FC<EmojiPickerProps> = ({
  selectedEmoji,
  onSelectEmoji,
}) => {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.segment }]}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>Emoji-Tag</Text>
      <View style={styles.emojis}>
        {EMOJIS.map((em) => {
          const active = selectedEmoji === em;
          return (
            <Pressable
              key={em}
              onPress={() => onSelectEmoji(em)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.emojiBtn,
                { backgroundColor: colors.segmentOn },
                active && { borderColor: colors.accent },
              ]}
            >
              <Text style={styles.emojiChar}>{em}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    height: 52,
    borderRadius: Radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Space.md + 2,
    paddingRight: Space.sm,
    gap: Space.sm,
  },
  label: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  emojis: {
    flexDirection: 'row',
    gap: Space.xs,
  },
  emojiBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiChar: {
    fontSize: FontSize.xl,
  },
});
