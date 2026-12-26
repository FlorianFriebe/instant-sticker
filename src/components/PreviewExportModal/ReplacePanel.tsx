/** "Sticker ersetzen": all stickers of the full pack as stills; the chosen one makes room. */
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { ArrowsLeftRight } from '../../icons';
import { PressableScale } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { stickerStillUri } from '../PacksTab/stickerUri';
import { Text } from '../ui/Text';
import { FlowButton } from './FlowButton';
import { replaceGrid, SAVE_BUTTON } from './saveFlowLayout';

const TITLE_LINE = FontSize.lg * 1.3;
const RING = 3;

interface ReplacePanelProps {
  pack: StickerPackInfo;
  /** Height of the whole panel. */
  height: number;
  fontScale: number;
  onReplace: (fileName: string) => void;
}

export function ReplacePanel({ pack, height, fontScale, onReplace }: ReplacePanelProps) {
  const { colors } = useTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const stickers = pack.stickers.filter((s) => !s.isPlaceholder);
  const room = height - TITLE_LINE * fontScale - SAVE_BUTTON - 2 * Space.sm;
  const { tile, gap } = replaceGrid(width, room, stickers.length);
  return (
    <>
      <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
        Welcher Sticker geht aus „{pack.name}“ raus?
      </Text>
      <View testID="replace-grid" style={[styles.grid, { gap }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {tile > 0 && stickers.map((s, i) => {
          const on = picked === s.fileName;
          return (
            <PressableScale
              key={s.fileName}
              onPress={() => setPicked(s.fileName)}
              accessibilityRole="button"
              accessibilityLabel={`Sticker ${i + 1} ersetzen`}
              accessibilityState={{ selected: on }}
              style={[styles.tile, { width: tile, height: tile, backgroundColor: colors.segment }]}
            >
              <Image source={{ uri: stickerStillUri(s) }} style={[styles.picture, on && styles.leaving]} resizeMode="contain" />
              {on && <View pointerEvents="none" style={[styles.ring, { borderColor: colors.selection }]} />}
            </PressableScale>
          );
        })}
      </View>
      <FlowButton
        label="Ersetzen"
        icon={(color) => <ArrowsLeftRight size={20} color={color} weight="bold" />}
        onPress={() => picked && onReplace(picked)}
        disabled={!picked}
      />
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.lg, lineHeight: TITLE_LINE },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { borderRadius: Radii.control, padding: Space.xs },
  picture: { width: '100%', height: '100%' },
  leaving: { opacity: 0.4 },
  ring: { ...StyleSheet.absoluteFill, borderWidth: RING, borderRadius: Radii.control },
});
