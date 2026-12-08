/**
 * Chat preview (tablet editor): a small piece of a real chat (name on top, a message from the other
 * person, your sticker as a sent message with time and ticks), the sticker as big as in a phone chat,
 * so small details can be checked at their real size. Animated stickers play: every frame is loaded
 * once and stacked, only the current one shows, so frames never pop in late.
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { Checks } from '../../../icons';
import { useTheme } from '../../../ThemeContext';
import { Fonts, FontSize, Radii, Space, WideEditor } from '../../../theme';
import { Text } from '../../ui/Text';
import type { ChatPreviewState } from './useChatPreview';

interface ChatPreviewProps {
  preview: ChatPreviewState;
  /** Without the chat head and the message (tabs with many settings). */
  compact?: boolean;
}

export function ChatPreview({ preview, compact = false }: ChatPreviewProps) {
  const { colors } = useTheme();
  const { frames, frameMs } = preview;
  const [frame, setFrame] = useState(0);
  const [loadedFor, setLoadedFor] = useState<{ frames: string[]; count: number }>({ frames, count: 0 });
  const loaded = loadedFor.frames === frames ? loadedFor.count : 0;
  const ready = frames.length > 0 && loaded >= frames.length;
  useEffect(() => {
    // Play only once every frame is decoded, so none shows up late.
    if (!ready || frames.length < 2 || frameMs <= 0) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % frames.length), frameMs);
    return () => clearInterval(id);
  }, [ready, frames, frameMs]);
  const current = frames.length > 0 ? frame % frames.length : 0;
  const onLoad = () =>
    setLoadedFor((prev) => (prev.frames === frames ? { frames, count: prev.count + 1 } : { frames, count: 1 }));
  return (
    <View style={[styles.box, { backgroundColor: colors.chat }]}>
      {compact ? null : (
        <View style={[styles.head, { backgroundColor: colors.sheet, borderColor: colors.line }]}>
          <View style={[styles.avatar, { backgroundColor: colors.segment }]} />
          <View style={styles.headText}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>Lisa</Text>
            <Text style={[styles.status, { color: colors.textSecondary }]}>online</Text>
          </View>
          <Text style={[styles.hint, { color: colors.textSecondary }]}>Vorschau · Handy-Größe</Text>
        </View>
      )}
      <View style={styles.body}>
        {compact ? (
          <Text style={[styles.hint, { color: colors.textSecondary }]}>Vorschau im Chat · Handy-Größe</Text>
        ) : (
          <View style={[styles.bubble, { backgroundColor: colors.sheet }]}>
            <Text style={[styles.msg, { color: colors.textPrimary }]}>Wie war dein Tag?</Text>
            <Text style={[styles.time, { color: colors.textSecondary }]}>19:12</Text>
          </View>
        )}
        <View style={styles.sticker}>
          {frames.map((uri, i) => (
            <Image
              key={uri}
              source={{ uri }}
              onLoad={onLoad}
              style={[styles.img, { opacity: i === current && ready ? 1 : 0 }]}
              resizeMode="contain"
              fadeDuration={0}
            />
          ))}
          {!ready && (preview.busy || frames.length > 0) ? <ActivityIndicator color={colors.textSecondary} /> : null}
        </View>
        <View style={[styles.stamp, { backgroundColor: colors.sheet }]}>
          <Text style={[styles.time, { color: colors.textSecondary }]}>19:13</Text>
          <Checks size={14} color={colors.accent} weight="bold" />
        </View>
      </View>
    </View>
  );
}

const AVATAR = 32;

const styles = StyleSheet.create({
  box: { borderRadius: Radii.lg, overflow: 'hidden' },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 },
  headText: { flex: 1 },
  name: { fontFamily: Fonts.semibold, fontSize: FontSize.md },
  status: { fontFamily: Fonts.regular, fontSize: FontSize.xs },
  hint: { fontFamily: Fonts.semibold, fontSize: FontSize.xs },
  body: { padding: Space.md, gap: Space.xs },
  bubble: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: Space.sm,
    borderRadius: Radii.md,
  },
  msg: { fontFamily: Fonts.regular, fontSize: FontSize.md },
  time: { fontFamily: Fonts.regular, fontSize: FontSize.xs },
  sticker: {
    alignSelf: 'flex-end',
    width: WideEditor.chatSticker,
    height: WideEditor.chatSticker,
    alignItems: 'center',
    justifyContent: 'center',
  },
  img: { position: 'absolute', width: '100%', height: '100%' },
  stamp: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xxs,
    paddingHorizontal: Space.sm,
    borderRadius: Radii.sm,
  },
});
