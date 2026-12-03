import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeContext';
import type { StickerPackInfo } from '../../types';
import { ShareSheet } from './ShareSheet';
import type { ShareSheetState } from './useShareSheet';

interface ShareSheetModalProps {
  /** Pack the shared stickers belong to; null hides the sheet. */
  pack: StickerPackInfo | null;
  state: ShareSheetState;
}

/** The share sheet in a modal with a dimmed backdrop; back and backdrop tap close it. */
export const ShareSheetModal: React.FC<ShareSheetModalProps> = ({ pack, state }) => {
  const { colors } = useTheme();
  const visible = pack != null && state.subject != null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={state.close}>
      <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
        <Pressable style={styles.flex} onPress={state.close} accessibilityLabel="Schließen" />
        {pack && <ShareSheet pack={pack} state={state} />}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
});
