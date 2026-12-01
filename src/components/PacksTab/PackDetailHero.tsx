import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  ArrowSquareOut,
  ArrowsClockwise,
  FilmStrip,
  Image as ImageIcon,
  Plus,
} from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { sharedStyles } from './sharedStyles';

interface PackDetailHeroProps {
  pack: StickerPackInfo;
  renaming: boolean;
  renameText: string;
  onChangeRenameText: (text: string) => void;
  onSaveRename: () => void;
  onActivate: () => void;
  onOpenWhatsApp: () => void;
}

/** Pack title (or rename field), meta pills, WhatsApp status and sync actions. */
export const PackDetailHero: React.FC<PackDetailHeroProps> = ({
  pack,
  renaming,
  renameText,
  onChangeRenameText,
  onSaveRename,
  onActivate,
  onOpenWhatsApp,
}) => {
  const statusColor = pack.addedToWhatsApp ? Colors.accent : Colors.warning;

  return (
    <View style={styles.detailHero}>
      {renaming ? (
        <View style={styles.renameRow}>
          <TextInput
            value={renameText}
            onChangeText={onChangeRenameText}
            style={sharedStyles.input}
            maxLength={32}
            autoFocus
          />
          <Pressable onPress={onSaveRename} style={sharedStyles.saveSmallBtn}>
            <Text style={sharedStyles.saveSmallText}>Speichern</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.detailTitle}>{pack.name}</Text>
      )}

      <View style={styles.statusMetaRow}>
        <View style={styles.badgePill}>
          {pack.animated ? (
            <FilmStrip size={13} color={Colors.textSecondary} weight="regular" />
          ) : (
            <ImageIcon size={13} color={Colors.textSecondary} weight="regular" />
          )}
          <Text style={styles.badgePillText}>
            {pack.animated ? 'Animierte GIFs' : 'Statische Bilder'}
          </Text>
        </View>
        <View style={styles.badgePill}>
          <Text style={styles.badgePillText}>
            {pack.realStickerCount} / 30 Sticker
          </Text>
        </View>
        <View
          style={[
            styles.statusDotPill,
            pack.addedToWhatsApp
              ? styles.statusPillActive
              : styles.statusPillPending,
          ]}
        >
          <View style={[sharedStyles.dot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusDotText, { color: statusColor }]}>
            {pack.addedToWhatsApp ? 'Aktiv in WA' : 'Ausstehend'}
          </Text>
        </View>
      </View>

      <View style={styles.detailActionRow}>
        <Pressable
          onPress={onActivate}
          style={[
            styles.waPrimaryBtn,
            pack.addedToWhatsApp && styles.waSecondaryBtn,
          ]}
        >
          {pack.addedToWhatsApp ? (
            <ArrowsClockwise size={16} color={Colors.textPrimary} weight="bold" />
          ) : (
            <Plus size={16} color={Colors.accentOn} weight="bold" />
          )}
          <Text
            style={[
              styles.waPrimaryText,
              pack.addedToWhatsApp && styles.waSecondaryText,
            ]}
          >
            {pack.addedToWhatsApp
              ? 'Mit WhatsApp synchronisieren'
              : 'In WhatsApp aktivieren'}
          </Text>
        </Pressable>

        <Pressable onPress={onOpenWhatsApp} style={styles.openWaBtn}>
          <ArrowSquareOut size={16} color={Colors.textPrimary} weight="regular" />
        </Pressable>
      </View>

      <Text style={styles.syncTip}>
        Tipp: Zeigt WhatsApp einen neuen Sticker im offenen Chat nicht sofort
        an, tippe im WhatsApp-Sticker-Menü kurz auf „+“ – dann lädt WhatsApp
        das Pack sofort neu.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  detailHero: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.md,
  },
  detailTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.title,
    fontWeight: FontWeight.bold,
  },
  renameRow: {
    flexDirection: 'row',
    gap: Space.sm,
    alignItems: 'center',
  },
  statusMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  badgePillText: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
  statusDotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  statusPillActive: {
    backgroundColor: Colors.accentSurface,
  },
  statusPillPending: {
    backgroundColor: Colors.warningSurface,
  },
  statusDotText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
  },
  detailActionRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  waPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.accent,
    paddingVertical: 11,
    borderRadius: Radii.md,
  },
  waSecondaryBtn: {
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  waPrimaryText: {
    color: Colors.accentOn,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  waSecondaryText: {
    color: Colors.textPrimary,
  },
  openWaBtn: {
    width: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncTip: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
    lineHeight: 16,
  },
});
