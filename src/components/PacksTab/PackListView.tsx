import React, { useRef, useState } from 'react';
import { RefreshControl, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { MagnifyingGlass, Plus } from 'phosphor-react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { haptic, listLayout, measureRect, popIn, shrinkOut, type ViewHandle } from '../../motion';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, HeaderLayout, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import type { StickerPackInfo } from '../../types';
import { ShareSheetModal, useShareSheet } from '../share';
import { GlassButton, SheetModal, Toast } from '../ui';
import { CreatePackSheet } from './CreatePackSheet';
import { EmptyPacks } from './EmptyPacks';
import { PackCard } from './PackCard';
import { PackMenuSheet } from './PackMenuSheet';
import { StickerSearchSheet } from './StickerSearchSheet';
import { STATUS_BAR_INSET, sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';

/** Round icon button in the header, same as on the home screen. */
const ICON_BTN = 44;
/** Full height of the header, status bar included; HeaderMorph draws its orange surface. */
export const PACKS_HEADER_HEIGHT = STATUS_BAR_INSET + Space.lg * 2 + HeaderLayout.row;
const ICON_SIZE = 20;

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
  const [searching, setSearching] = useState(false);
  const menuPack = packs.find((p) => p.identifier === menuPackId) ?? null;
  const sharePack = packs.find((p) => p.identifier === sharePackId) ?? null;
  const packShare = useShareSheet(sharePack);
  const closeMenu = () => setMenuPackId(null);
  const cards = useRef(new Map<string, ViewHandle>());
  // U2: the pack grows out of its card, so the card's place on screen goes along.
  const openPack = (packId: string) =>
    measureRect(cards.current.get(packId) ?? null, (rect) => state.openPack(packId, rect));

  return (
    // Transparent like the home tab: the orange surface behind both tabs (HeaderMorph) shows through.
    <View style={sharedStyles.root}>
      {/* Header colour runs behind the status bar, so its icons stay light. */}
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.headerText }]}>Packs</Text>
        {packs.some((p) => p.realStickerCount > 0) ? (
          <GlassButton
            onAccent
            size={ICON_BTN}
            accessibilityLabel="Sticker suchen"
            onPress={() => setSearching(true)}
            icon={<MagnifyingGlass size={ICON_SIZE} color={colors.headerText} weight="regular" />}
          />
        ) : null}
        <GlassButton
          onAccent
          size={ICON_BTN}
          accessibilityLabel="Neues Pack"
          onPress={state.openCreating}
          icon={<Plus size={ICON_SIZE} color={colors.headerText} weight="regular" />}
        />
      </View>

      {packs.length === 0 ? (
        <EmptyPacks onCreate={state.openCreating} />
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
          {/* A new pack pops in (C6); a deleted one shrinks away and the rest move up (C4). */}
          <LayoutAnimationConfig skipEntering>
            {packs.map((pack) => (
              <Animated.View key={pack.identifier} entering={popIn} exiting={shrinkOut} layout={listLayout}>
                <View
                  collapsable={false}
                  ref={(v) => {
                    if (v) cards.current.set(pack.identifier, v);
                    else cards.current.delete(pack.identifier);
                  }}
                >
                  <PackCard
                    pack={pack}
                    onPress={() => openPack(pack.identifier)}
                    onLongPress={() => {
                      haptic('dragStart');
                      setMenuPackId(pack.identifier);
                    }}
                    onUpdate={() => onActivatePack(pack.identifier)}
                  />
                </View>
              </Animated.View>
            ))}
          </LayoutAnimationConfig>
        </ScrollView>
      )}

      {(toastMsg ?? packShare.message) && (
        <View style={styles.toast} pointerEvents="none">
          <Toast message={toastMsg ?? packShare.message ?? ''} />
        </View>
      )}

      <SheetModal visible={menuPack != null} onClose={closeMenu} avoidKeyboard>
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
              packShare.open({ kind: 'pack' });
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
      </SheetModal>

      <ShareSheetModal pack={sharePack} state={packShare} />

      <StickerSearchSheet
        visible={searching}
        packs={packs}
        onOpenSticker={state.openSticker}
        onClose={() => setSearching(false)}
      />

      <CreatePackSheet
        visible={creating}
        name={state.newName}
        onChangeName={state.setNewName}
        animated={state.newAnimated}
        onChangeAnimated={state.setNewAnimated}
        onSave={state.handleSaveNewPack}
        onClose={state.closeCreating}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingTop: STATUS_BAR_INSET + Space.lg,
    paddingBottom: Space.lg,
    // As tall as the home header, so the orange bar keeps its size between tabs.
    minHeight: PACKS_HEADER_HEIGHT,
  },
  title: {
    flex: 1,
    marginLeft: Space.xs,
    fontFamily: Fonts.bold,
    fontSize: FontSize.headline,
    letterSpacing: -0.6,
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
