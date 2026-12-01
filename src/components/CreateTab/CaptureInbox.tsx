import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { X } from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { LoadedMedia } from '../../types';
import { formatDuration } from './galleryLayout';

interface CaptureInboxProps {
  items: LoadedMedia[];
  onSelectMedia: (media: LoadedMedia) => void;
  onRemoveItem: (uri: string) => void;
  onClear: () => void;
}

/** Horizontal strip of screenshots/recordings caught by "Sticker-Fang". */
export const CaptureInbox: React.FC<CaptureInboxProps> = ({
  items,
  onSelectMedia,
  onRemoveItem,
  onClear,
}) => (
  <View style={styles.inboxSection}>
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>Aufnahmen ({items.length})</Text>
      <Pressable onPress={onClear}>
        <Text style={styles.clearLink}>Alle leeren</Text>
      </Pressable>
    </View>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.inboxRow}
    >
      {items.map((cap) => (
        <Pressable
          key={cap.uri}
          onPress={() => onSelectMedia(cap)}
          style={styles.inboxTile}
        >
          <Image
            source={{ uri: cap.uri }}
            style={styles.inboxImg}
            resizeMode="cover"
          />
          {cap.kind !== 'static' && (
            <View style={styles.miniTypePill}>
              <Text style={styles.miniTypeText}>
                {cap.kind === 'gif' ? 'GIF' : formatDuration(cap.durationMs)}
              </Text>
            </View>
          )}
          <Pressable
            onPress={() => onRemoveItem(cap.uri)}
            style={styles.inboxDelBtn}
          >
            <X size={11} color={Colors.white} weight="bold" />
          </Pressable>
        </Pressable>
      ))}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  inboxSection: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Space.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Space.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.body,
    fontWeight: FontWeight.bold,
  },
  clearLink: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  inboxRow: {
    gap: Space.sm,
  },
  inboxTile: {
    width: 72,
    height: 92,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: Colors.elevated,
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inboxImg: {
    width: '100%',
    height: '100%',
  },
  inboxDelBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.overlayStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTypePill: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: Colors.overlayStrong,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  miniTypeText: {
    color: Colors.white,
    fontSize: FontSize.micro,
    fontWeight: FontWeight.bold,
  },
});
