import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretRight } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { sharedStyles } from './sharedStyles';

interface PackCardProps {
  pack: StickerPackInfo;
  onPress: () => void;
}

/** One pack in the list: name, type, WhatsApp status and up to 4 previews. */
export const PackCard: React.FC<PackCardProps> = ({ pack, onPress }) => {
  const previews = pack.stickers.filter((s) => !s.isPlaceholder).slice(0, 4);
  const statusColor = pack.addedToWhatsApp ? Colors.accent : Colors.warning;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.packCard,
        pressed && { backgroundColor: Colors.elevated },
      ]}
    >
      <View style={styles.packCardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.packName} numberOfLines={1}>
            {pack.name}
          </Text>
          <View style={styles.packSubRow}>
            <Text style={styles.packSub}>
              {pack.animated ? 'GIFs' : 'Bilder'} · {pack.realStickerCount}/30
            </Text>
            <View style={styles.inlineStatus}>
              <View
                style={[sharedStyles.dot, { backgroundColor: statusColor }]}
              />
              <Text style={[styles.inlineStatusText, { color: statusColor }]}>
                {pack.addedToWhatsApp ? 'Aktiv' : 'Ausstehend'}
              </Text>
            </View>
          </View>
        </View>
        <CaretRight size={18} color={Colors.textMuted} weight="regular" />
      </View>

      {previews.length > 0 && (
        <View style={styles.previewRow}>
          {previews.map((st) => (
            <View key={st.fileName} style={styles.previewMiniTile}>
              <Image
                source={{ uri: `${st.fileUri}?v=${st.createdAt}` }}
                style={styles.previewMiniImg}
                resizeMode="contain"
              />
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  packCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.md,
  },
  packCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  packName: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
  },
  packSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 3,
  },
  packSub: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  inlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inlineStatusText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  previewRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  previewMiniTile: {
    width: 62,
    height: 62,
    borderRadius: Radii.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMiniImg: {
    width: '100%',
    height: '100%',
  },
});
