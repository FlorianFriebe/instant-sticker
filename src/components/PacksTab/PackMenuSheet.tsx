import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Text';
import { ArrowsClockwise, ArrowsSplit, CheckCircle, PencilSimple, ShareNetwork, Trash } from '../../icons';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { BottomSheet, Button } from '../ui';
import { PressableScale } from '../../motion';

const NAME_MAX = 32;
const THUMB = 44;
const ROW_ICON = 36;

interface PackMenuSheetProps {
  pack: StickerPackInfo;
  onRename: (name: string) => void;
  onShare: () => void;
  onUpdateWhatsApp: () => void;
  onDelete: () => void;
  /** "Auswählen": starts selecting several packs with this one. */
  onSelect: () => void;
  /** "Aufteilen": the back half of the stickers moves into a new pack. */
  onSplit: () => void;
  /** Swipe down closes the menu. */
  onClose: () => void;
}

interface RowProps {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  onPress: () => void;
}

function MenuRow({ icon, label, danger = false, onPress }: RowProps) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.row, { backgroundColor: 'transparent' }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? colors.dangerSurface : colors.segment }]}>
        {icon}
      </View>
      <Text style={[styles.rowLabel, { color: danger ? colors.danger : colors.textPrimary }]}>{label}</Text>
    </PressableScale>
  );
}

/** Long press or ⋮ on a pack card: select several, rename, share, split, update in WhatsApp, delete. */
export const PackMenuSheet: React.FC<PackMenuSheetProps> = ({
  pack,
  onRename,
  onShare,
  onUpdateWhatsApp,
  onDelete,
  onSelect,
  onSplit,
  onClose,
}) => {
  const { colors } = useTheme();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(pack.name);
  const cover = pack.stickers.find((s) => !s.isPlaceholder);
  const hasStickers = pack.realStickerCount > 0;
  const clean = name.trim();

  return (
    <BottomSheet onDismiss={onClose}>
      <View style={styles.header}>
        <View style={[styles.thumb, { backgroundColor: colors.segment }]}>
          {cover ? (
            <Image
              source={{ uri: `${cover.fileUri}?v=${cover.createdAt}` }}
              style={styles.thumbImg}
              resizeMode="contain"
            />
          ) : null}
        </View>
        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {pack.name}
          </Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {pack.animated ? 'Animiert' : 'Statisch'} · {pack.realStickerCount} Sticker
          </Text>
        </View>
      </View>

      {renaming ? (
        <View style={styles.renameBox}>
          <View style={[styles.inputBox, { backgroundColor: colors.card, borderColor: colors.accent }]}>
            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={NAME_MAX}
              autoFocus
              selectTextOnFocus
              returnKeyType="done"
              onSubmitEditing={() => clean && onRename(clean)}
              style={[styles.input, { color: colors.textPrimary }]}
            />
            <Text style={[styles.counter, { color: colors.textSecondary }]}>
              {name.length} / {NAME_MAX}
            </Text>
          </View>
          <Button label="Sichern" onPress={() => onRename(clean)} disabled={!clean} />
        </View>
      ) : (
        <View>
          <MenuRow
            icon={<CheckCircle size={18} color={colors.textPrimary} />}
            label="Auswählen"
            onPress={onSelect}
          />
          <MenuRow
            icon={<PencilSimple size={18} color={colors.textPrimary} />}
            label="Umbenennen"
            onPress={() => setRenaming(true)}
          />
          {hasStickers ? (
            <MenuRow
              icon={<ShareNetwork size={18} color={colors.textPrimary} />}
              label="Teilen"
              onPress={onShare}
            />
          ) : null}
          {pack.realStickerCount >= 2 ? (
            <MenuRow
              icon={<ArrowsSplit size={18} color={colors.textPrimary} />}
              label="Aufteilen"
              onPress={onSplit}
            />
          ) : null}
          <MenuRow
            icon={<ArrowsClockwise size={18} color={colors.textPrimary} weight="bold" />}
            label={pack.addedToWhatsApp ? 'In WhatsApp aktualisieren' : 'Zu WhatsApp hinzufügen'}
            onPress={onUpdateWhatsApp}
          />
          <MenuRow
            icon={<Trash size={18} color={colors.danger} />}
            label="Löschen"
            danger
            onPress={onDelete}
          />
        </View>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  thumb: { width: THUMB, height: THUMB, borderRadius: Radii.md, overflow: 'hidden' },
  thumbImg: { width: '100%', height: '100%' },
  titleCol: { flex: 1, minWidth: 0, gap: Space.xs },
  title: { fontFamily: Fonts.semibold, fontSize: FontSize.xl },
  sub: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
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
    borderRadius: ROW_ICON / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { fontFamily: Fonts.medium, fontSize: FontSize.lg },
  renameBox: { gap: Space.md },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: Radii.lg,
    paddingHorizontal: Space.md,
  },
  input: { flex: 1, fontFamily: Fonts.medium, fontSize: FontSize.lg, paddingVertical: Space.sm },
  counter: { fontFamily: Fonts.regular, fontSize: FontSize.sm },
});
