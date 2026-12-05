import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Clipboard, FolderOpen, TextT } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BottomSheet, SheetModal } from '../ui';

export interface NewStickerSource {
  key: string;
  label: string;
  sub: string;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
}

interface NewStickerSheetProps {
  visible: boolean;
  sources: NewStickerSource[];
  onClose: () => void;
}

const ROW_ICON = 40;
const ICON = 20;

/** Header "+": where a new sticker starts (files, text only, clipboard …). */
export const NewStickerSheet: React.FC<NewStickerSheetProps> = ({ visible, sources, onClose }) => {
  const { colors } = useTheme();
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <BottomSheet onDismiss={onClose}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Neuer Sticker</Text>
        <View>
          {sources.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => {
                onClose();
                s.onPress();
              }}
              accessibilityRole="button"
              accessibilityLabel={s.label}
              style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.segment : 'transparent' }]}
            >
              <View style={[styles.rowIcon, { backgroundColor: colors.segment }]}>{s.icon(colors.textPrimary)}</View>
              <View style={styles.textCol}>
                <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{s.label}</Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{s.sub}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </SheetModal>
  );
};

/** Files, text only and the clipboard. */
export function newStickerSources(
  onPickFiles: () => void,
  onTextOnly: () => void,
  onClipboard: () => void
): NewStickerSource[] {
  return [
    {
      key: 'files',
      label: 'Aus Dateien',
      sub: 'Google Fotos, Downloads; auch mehrere auf einmal',
      icon: (c) => <FolderOpen size={ICON} color={c} />,
      onPress: onPickFiles,
    },
    {
      key: 'text',
      label: 'Nur Text',
      sub: 'Sticker ohne Bild, z. B. „bin unterwegs“',
      icon: (c) => <TextT size={ICON} color={c} weight="bold" />,
      onPress: onTextOnly,
    },
    {
      key: 'clipboard',
      label: 'Aus Zwischenablage',
      sub: 'Kopiertes Bild, GIF oder Video',
      icon: (c) => <Clipboard size={ICON} color={c} />,
      onPress: onClipboard,
    },
  ];
}

const styles = StyleSheet.create({
  title: { fontFamily: Fonts.bold, fontSize: FontSize.title, marginBottom: Space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.xs,
    borderRadius: Radii.md,
  },
  rowIcon: {
    width: ROW_ICON,
    height: ROW_ICON,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: Space.xxs },
  rowLabel: { fontFamily: Fonts.semibold, fontSize: FontSize.lg },
  rowSub: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
