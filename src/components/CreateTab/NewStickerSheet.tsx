import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Text';
import { Camera, Clipboard, FolderOpen, FolderSimplePlus, Images, TextT } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BottomSheet, SheetModal } from '../ui';
import { PressableScale } from '../../motion';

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
  /** "Neues Pack": an empty pack to fill later. */
  onNewPack: () => void;
  /** Packs tab: the pack comes first and is marked. */
  packFirst?: boolean;
  onClose: () => void;
}

const ROW_ICON = 40;
const ICON = 20;

/**
 * Header "+" on both tabs: one sheet for everything new. A new sticker
 * (files, text only, clipboard …) and a new pack; on the Packs tab the pack is on top.
 */
export const NewStickerSheet: React.FC<NewStickerSheetProps> = ({
  visible,
  sources,
  onNewPack,
  packFirst = false,
  onClose,
}) => {
  const { colors } = useTheme();
  const row = (s: NewStickerSource, marked: boolean) => (
    <PressableScale
      key={s.key}
      onPress={() => {
        onClose();
        s.onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={s.label}
      style={[
        styles.row,
        {
          backgroundColor: marked ? colors.accentSurface : 'transparent',
          borderColor: marked ? colors.accent : 'transparent',
        },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: marked ? colors.accent : colors.segment }]}>
        {s.icon(marked ? colors.accentOn : colors.textPrimary)}
      </View>
      <View style={styles.textCol}>
        <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{s.label}</Text>
        <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{s.sub}</Text>
      </View>
    </PressableScale>
  );
  const pack: NewStickerSource = {
    key: 'pack',
    label: 'Neues Pack',
    sub: 'Leeres Pack anlegen, Sticker kommen später rein',
    icon: (c) => <FolderSimplePlus size={ICON} color={c} weight="bold" />,
    onPress: onNewPack,
  };
  const caption = (text: string) => (
    <Text style={[styles.caption, { color: colors.textSecondary }]}>{text}</Text>
  );
  const stickerPart = (
    <View>
      {caption('NEUER STICKER')}
      {sources.map((s) => row(s, false))}
    </View>
  );
  const packPart = (
    <View>
      {caption('NEUES PACK')}
      {row(pack, packFirst)}
    </View>
  );
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <BottomSheet onDismiss={onClose}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Was möchtest du erstellen?</Text>
        <View style={styles.parts}>
          {packFirst ? packPart : stickerPart}
          {packFirst ? stickerPart : packPart}
        </View>
      </BottomSheet>
    </SheetModal>
  );
};

/** Files, text only and the clipboard; with `onGallery` (Packs tab) the in-app gallery first. */
interface StickerSourceActions {
  onPickFiles: () => void;
  /** "Foto aufnehmen": the camera app. */
  onCamera: () => void;
  onTextOnly: () => void;
  onClipboard: () => void;
  /** Packs tab only: back to the in-app gallery. */
  onGallery?: () => void;
}

export function newStickerSources({
  onPickFiles,
  onCamera,
  onTextOnly,
  onClipboard,
  onGallery,
}: StickerSourceActions): NewStickerSource[] {
  const gallery: NewStickerSource[] = onGallery
    ? [
        {
          key: 'gallery',
          label: 'Aus der Galerie',
          sub: 'Screenshot, Video oder GIF vom Handy',
          icon: (c) => <Images size={ICON} color={c} />,
          onPress: onGallery,
        },
      ]
    : [];
  return [
    ...gallery,
    {
      key: 'files',
      label: 'Aus Dateien',
      sub: 'Google Fotos, Downloads; auch mehrere auf einmal',
      icon: (c) => <FolderOpen size={ICON} color={c} />,
      onPress: onPickFiles,
    },
    {
      key: 'camera',
      label: 'Foto aufnehmen',
      sub: 'Mit der Kamera, direkt in den Editor',
      icon: (c) => <Camera size={ICON} color={c} />,
      onPress: onCamera,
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
  parts: { gap: Space.md },
  caption: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.tiny,
    letterSpacing: 0.6,
    marginBottom: Space.xs,
    paddingHorizontal: Space.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.sm,
    paddingHorizontal: Space.xs,
    borderRadius: Radii.md,
    borderWidth: 1.5,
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
