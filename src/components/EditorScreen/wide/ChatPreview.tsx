/**
 * Chat preview (tablet editor): the sticker as big as it shows in a phone chat, on a chat
 * background, so small details can be checked at their real size. Animated stickers play.
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, WideEditor } from '../../../theme';
import { Text } from '../../ui/Text';
import type { ChatPreviewState } from './useChatPreview';

export function ChatPreview({ preview }: { preview: ChatPreviewState }) {
  const { colors } = useTheme();
  const [frame, setFrame] = useState(0);
  const { frames, frameMs } = preview;
  useEffect(() => {
    if (frames.length < 2 || frameMs <= 0) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % frames.length), frameMs);
    return () => clearInterval(id);
  }, [frames, frameMs]);
  const uri = frames.length > 0 ? frames[frame % frames.length] : undefined;
  return (
    <View style={[styles.box, { backgroundColor: colors.chat }]}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>Vorschau im Chat · Handy-Größe</Text>
      <View style={styles.sticker}>
        {uri ? <Image source={{ uri }} style={styles.img} resizeMode="contain" fadeDuration={0} /> : null}
        {preview.busy && !uri ? <ActivityIndicator color={colors.textSecondary} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: Radii.lg, padding: Space.md, gap: Space.sm },
  label: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  sticker: {
    alignSelf: 'flex-end',
    width: WideEditor.chatSticker,
    height: WideEditor.chatSticker,
    alignItems: 'center',
    justifyContent: 'center',
  },
  img: { width: '100%', height: '100%' },
});
