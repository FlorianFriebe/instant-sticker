import React, { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretRight, Star } from 'phosphor-react-native';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerItemInfo } from '../../types';
import { BottomSheet, Button } from '../ui';
import { EMOJI_CHOICES, MAX_EMOJI_TAGS, toggleEmoji } from './emojiTags';

const EMOJI_CELL = 40;
const THUMB = 56;

interface EditStickerSheetProps {
  /** Sticker to edit; null hides the sheet. */
  sticker: StickerItemInfo | null;
  busy: boolean;
  onSave: (emojis: string[]) => void;
  onMakeTrayIcon: () => void;
  onClose: () => void;
}

/** "Bearbeiten": emoji tags for WhatsApp search and "Als Pack-Icon". */
export const EditStickerSheet: React.FC<EditStickerSheetProps> = ({ sticker, onClose, ...rest }) => (
  <Modal visible={sticker != null} transparent animationType="fade" onRequestClose={onClose}>
    {sticker && <EditBody key={sticker.fileName} sticker={sticker} onClose={onClose} {...rest} />}
  </Modal>
);

function EditBody({ sticker, busy, onSave, onMakeTrayIcon, onClose }: EditStickerSheetProps & { sticker: StickerItemInfo }) {
  const { colors } = useTheme();
  const [tags, setTags] = useState(sticker.emojis.slice(0, MAX_EMOJI_TAGS));
  const choices = [...sticker.emojis.filter((e) => !EMOJI_CHOICES.includes(e)), ...EMOJI_CHOICES];

  return (
    <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
      <Pressable style={styles.flex} onPress={onClose} accessibilityLabel="Schließen" />
      <BottomSheet onDismiss={onClose}>
        <View style={styles.head}>
          <View style={[styles.thumb, { backgroundColor: colors.thumb }]}>
            <Image source={{ uri: `${sticker.fileUri}?v=${sticker.createdAt}` }} style={styles.thumbImg} />
          </View>
          <View style={styles.grow}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Sticker bearbeiten</Text>
            <Text style={[styles.sub, { color: colors.textSecondary }]}>
              Bis zu {MAX_EMOJI_TAGS} Emojis. WhatsApp findet den Sticker darüber.
            </Text>
          </View>
        </View>

        <View style={styles.grid}>
          {choices.map((e) => {
            const on = tags.includes(e);
            return (
              <Pressable
                key={e}
                onPress={() => {
                  haptic('select');
                  setTags((t) => toggleEmoji(t, e));
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={[
                  styles.cell,
                  { backgroundColor: on ? colors.accentSurface : colors.segment, borderColor: on ? colors.accent : 'transparent' },
                ]}
              >
                <Text style={styles.emoji}>{e}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={onMakeTrayIcon}
          accessibilityRole="button"
          style={({ pressed }) => [styles.row, { backgroundColor: colors.segment, opacity: pressed ? 0.7 : 1 }]}
        >
          <Star size={20} color={colors.textPrimary} />
          <Text style={[styles.rowTitle, styles.grow, { color: colors.textPrimary }]}>Als Pack-Icon verwenden</Text>
          <CaretRight size={18} color={colors.textSecondary} />
        </Pressable>

        <Button label="Speichern" onPress={() => onSave(tags)} loading={busy} disabled={busy || tags.length === 0} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  thumb: { width: THUMB, height: THUMB, borderRadius: Radii.md, padding: Space.xs },
  thumbImg: { width: '100%', height: '100%' },
  grow: { flex: 1, gap: 2 },
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.body },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm, justifyContent: 'center' },
  cell: {
    width: EMOJI_CELL,
    height: EMOJI_CELL,
    borderRadius: Radii.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: FontSize.title },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, padding: Space.md, borderRadius: Radii.xl },
  rowTitle: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
});
