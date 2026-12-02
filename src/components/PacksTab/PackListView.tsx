import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Plus } from 'phosphor-react-native';
import { haptic } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Radii, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import type { StickerPackInfo } from '../../types';
import { Toast } from '../ui';
import { CreatePackSheet } from './CreatePackSheet';
import { EmptyPacks } from './EmptyPacks';
import { PackCard } from './PackCard';
import { PackMenuSheet } from './PackMenuSheet';
import { SharePackSheet } from './SharePackSheet';
import { STATUS_BAR_INSET, sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';
import { useSharePack } from './useSharePack';

/** Round icon button in the header. */
const ICON_BTN = 44;

interface PackListViewProps {
  packs: StickerPackInfo[];
  state: PacksTabState;
  /** Adds or refreshes a pack in WhatsApp straight from its card. */
  onActivatePack: (packIdentifier: string) => void;
}

export const PackListView: React.FC<PackListViewProps> = ({ packs, state, onActivatePack }) => {
  const { colors } = useTheme();
  const { creating, refreshing, toastMsg } = state;
  const [menuPackId, setMenuPackId] = useState<string | null>(null);
  const [sharePackId, setSharePackId] = useState<string | null>(null);
  const menuPack = packs.find((p) => p.identifier === menuPackId) ?? null;
  const sharePack = packs.find((p) => p.identifier === sharePackId) ?? null;
  const packShare = useSharePack(sharePackId ?? '', (msg) => Alert.alert('Teilen', msg));
  const closeMenu = () => setMenuPackId(null);

  return (
    <View style={[sharedStyles.root, { backgroundColor: colors.bg }]}>
      {/* Header colour runs behind the status bar, so its icons stay light. */}
      <StatusBar barStyle="light-content" />
      <View style={[styles.header, { backgroundColor: colors.header }]}>
        <Text style={[styles.title, { color: colors.headerText }]}>Packs</Text>
        <Pressable
          onPress={state.toggleCreating}
          accessibilityRole="button"
          accessibilityLabel="Neues Pack"
          style={({ pressed }) => [
            styles.iconBtn,
            { backgroundColor: colors.headerButton, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Plus size={22} color={colors.accent} weight="bold" />
        </Pressable>
      </View>

      {packs.length === 0 ? (
        <EmptyPacks onCreate={state.toggleCreating} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={state.handleManualRefresh}
              colors={[colors.accent]}
              progressBackgroundColor={colors.card}
            />
          }
        >
          {packs.map((pack) => (
            <PackCard
              key={pack.identifier}
              pack={pack}
              onPress={() => state.openPack(pack.identifier)}
              onLongPress={() => {
                haptic('select');
                setMenuPackId(pack.identifier);
              }}
              onUpdate={() => onActivatePack(pack.identifier)}
            />
          ))}
        </ScrollView>
      )}

      {toastMsg && (
        <View style={styles.toast} pointerEvents="none">
          <Toast message={toastMsg} />
        </View>
      )}

      <Modal visible={menuPack != null} transparent animationType="fade" onRequestClose={closeMenu}>
        <KeyboardAvoidingView behavior="padding" style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <Pressable style={styles.flex} onPress={closeMenu} accessibilityLabel="Schließen" />
          {menuPack && (
            <PackMenuSheet
              key={menuPack.identifier}
              pack={menuPack}
              onClose={closeMenu}
              onRename={(name) => {
                closeMenu();
                state.renamePack(menuPack.identifier, name);
              }}
              onShare={() => {
                closeMenu();
                setSharePackId(menuPack.identifier);
                packShare.open();
              }}
              onUpdateWhatsApp={() => {
                closeMenu();
                onActivatePack(menuPack.identifier);
              }}
              onDelete={() => {
                closeMenu();
                state.confirmDeletePack(menuPack);
              }}
            />
          )}
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={packShare.visible && sharePack != null} transparent animationType="fade" onRequestClose={packShare.close}>
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <Pressable style={styles.flex} onPress={packShare.close} accessibilityLabel="Schließen" />
          {sharePack && <SharePackSheet pack={sharePack} state={packShare} />}
        </View>
      </Modal>

      <CreatePackSheet
        visible={creating}
        name={state.newName}
        onChangeName={state.setNewName}
        animated={state.newAnimated}
        onChangeAnimated={state.setNewAnimated}
        onSave={state.handleSaveNewPack}
        onClose={state.toggleCreating}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.lg,
    borderBottomLeftRadius: Radii.sheet,
    borderBottomRightRadius: Radii.sheet,
  },
  title: {
    flex: 1,
    marginLeft: Space.xs,
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.6,
  },
  iconBtn: {
    width: ICON_BTN,
    height: ICON_BTN,
    borderRadius: ICON_BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: Space.lg,
    paddingTop: Space.md,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
    gap: Space.sm + 2,
  },
  toast: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + Space.sm,
  },
});
