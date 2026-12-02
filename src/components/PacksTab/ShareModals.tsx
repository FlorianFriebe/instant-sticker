import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import type { StickerPackInfo } from '../../types';
import { SharePackSheet } from './SharePackSheet';
import { ShareStickerSheet } from './ShareStickerSheet';
import type { SharePackState } from './useSharePack';
import type { ShareStickerState } from './useShareSticker';

interface ShareModalsProps {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  sticker: ShareStickerState;
  packShare: SharePackState;
}

/** Bottom-sheet modals of the pack detail view: "Sticker teilen" and "Pack teilen". */
export const ShareModals: React.FC<ShareModalsProps> = ({ pack, packs, sticker, packShare }) => {
  const { colors } = useTheme();
  return (
    <>
      <Modal visible={sticker.sticker != null} transparent animationType="fade" onRequestClose={sticker.close}>
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <Pressable style={styles.flex} onPress={sticker.close} accessibilityLabel="Schließen" />
          {sticker.sticker && (
            <ShareStickerSheet
              pack={pack}
              packs={packs}
              sticker={sticker.sticker}
              format={sticker.format}
              onChangeFormat={sticker.setFormat}
              target={sticker.target}
              onChangeTarget={sticker.setTarget}
              installed={sticker.installed}
              busy={sticker.busy}
              onShare={sticker.share}
              onSaveToGallery={sticker.saveToGallery}
              onCopyToPack={sticker.copyToPack}
              onClose={sticker.close}
            />
          )}
        </View>
      </Modal>
      <Modal visible={packShare.visible} transparent animationType="fade" onRequestClose={packShare.close}>
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <Pressable style={styles.flex} onPress={packShare.close} accessibilityLabel="Schließen" />
          <SharePackSheet pack={pack} state={packShare} />
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
});
