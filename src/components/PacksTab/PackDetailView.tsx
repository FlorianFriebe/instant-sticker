import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CaretLeft, PencilSimple, ShareNetwork, Stack } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import { BOTTOM_NAV_SPACE } from '../BottomNav';
import type { StickerPackInfo } from '../../types';
import { Card, GlassButton, Toast } from '../ui';
import { formatKb } from './format';
import { PackDetailHero } from './PackDetailHero';
import { PackEditView } from './PackEditView';
import { SelectionActionBar } from './SelectionActionBar';
import { ShareModals } from './ShareModals';
import { StickerGrid } from './StickerGrid';
import { UndoBar } from './UndoBar';
import { UNDO_MS } from './usePendingDelete';
import { sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';
import { useSharePack } from './useSharePack';
import { useShareSticker } from './useShareSticker';

/** Space kept free below the grid so the floating action bar does not cover stickers. */
const ACTION_BAR_SPACE = 96;
/** WhatsApp allows at most 30 stickers per pack. */
const MAX_STICKERS = 30;

interface PackDetailViewProps {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  state: PacksTabState;
  onActivatePack: (packIdentifier: string) => void;
  /** Picks media and opens the editor with this pack as the target. */
  onNewSticker: (packIdentifier: string) => void;
}

export const PackDetailView: React.FC<PackDetailViewProps> = ({
  pack,
  packs,
  onRefresh,
  state,
  onActivatePack,
  onNewSticker,
}) => {
  const { colors } = useTheme();
  const share = useShareSticker(pack.identifier, onRefresh);
  const packShare = useSharePack(pack.identifier, share.toast);
  const { multiSelectMode, selectedSticker, selectedFileNames } = state;
  const pending =
    state.pendingDelete?.packId === pack.identifier ? state.pendingDelete : null;
  const realStickers = pack.stickers.filter(
    (s) => !s.isPlaceholder && !pending?.fileNames.includes(s.fileName)
  );
  const showSingleBar = !multiSelectMode && selectedSticker != null;
  const canAddSticker = !multiSelectMode && realStickers.length < MAX_STICKERS;

  if (state.renaming) {
    return (
      <PackEditView
        pack={pack}
        name={state.renameText}
        onChangeName={state.setRenameText}
        onCancel={() => state.toggleRenaming(pack.name)}
        onSave={() => state.saveRename(pack.identifier)}
        onDelete={() => state.confirmDeletePack(pack)}
      />
    );
  }

  const selectionLabel = multiSelectMode
    ? `${selectedFileNames.length} ausgewählt`
    : selectedSticker
      ? `1 ausgewählt · ${formatKb(selectedSticker.sizeBytes)} KB`
      : `${realStickers.length} Sticker`;

  return (
    <View style={[sharedStyles.root, { backgroundColor: colors.bg }]}>
      <View style={sharedStyles.topBar}>
        <GlassButton
          icon={<CaretLeft size={20} color={colors.textPrimary} weight="bold" />}
          onPress={state.closePack}
          accessibilityLabel="Zurück zu den Packs"
          size={44}
        />
        <View style={sharedStyles.spacer} />
        {realStickers.length > 0 && (
          <Pressable
            onPress={state.toggleMultiSelectMode}
            accessibilityRole="button"
            style={[
              sharedStyles.pillBtn,
              multiSelectMode
                ? { backgroundColor: colors.inverse }
                : [styles.glass, { backgroundColor: colors.glass, borderColor: colors.glassBorder }],
            ]}
          >
            <Text
              style={[
                sharedStyles.pillBtnText,
                { color: multiSelectMode ? colors.inverseText : colors.textPrimary },
              ]}
            >
              {multiSelectMode ? 'Fertig' : 'Auswählen'}
            </Text>
          </Pressable>
        )}
        {!multiSelectMode && realStickers.length > 0 && (
          <GlassButton
            icon={<ShareNetwork size={18} color={colors.textPrimary} weight="regular" />}
            onPress={packShare.open}
            accessibilityLabel="Pack teilen"
            size={44}
          />
        )}
        {!multiSelectMode && (
          <GlassButton
            icon={<PencilSimple size={18} color={colors.textPrimary} weight="regular" />}
            onPress={() => state.toggleRenaming(pack.name)}
            accessibilityLabel="Pack bearbeiten"
            size={44}
          />
        )}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          (multiSelectMode || showSingleBar) && { paddingBottom: BOTTOM_NAV_SPACE + ACTION_BAR_SPACE },
        ]}
      >
        <PackDetailHero
          pack={pack}
          onActivate={() => onActivatePack(pack.identifier)}
        />

        {realStickers.length === 0 ? (
          <>
            <Card style={styles.empty}>
              <Stack size={26} color={colors.textSecondary} weight="regular" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                Noch keine Sticker in diesem Pack.
              </Text>
            </Card>
            <StickerGrid
              stickers={[]}
              multiSelectMode={false}
              selectedFileNames={[]}
              selectedFileName={undefined}
              onPressSticker={state.pressSticker}
              onLongPressSticker={state.longPressSticker}
              onAddNew={() => onNewSticker(pack.identifier)}
            />
          </>
        ) : (
          <>
            <View style={styles.selectionRow}>
              <Text style={[styles.selectionText, { color: colors.textPrimary }]}>{selectionLabel}</Text>
              {!multiSelectMode && (
                <Text style={[styles.selectionHint, { color: colors.textSecondary }]}>
                  Halten für Mehrfachauswahl
                </Text>
              )}
            </View>
            <StickerGrid
              stickers={realStickers}
              multiSelectMode={multiSelectMode}
              selectedFileNames={selectedFileNames}
              selectedFileName={selectedSticker?.fileName}
              onPressSticker={state.pressSticker}
              onLongPressSticker={state.longPressSticker}
              onAddNew={canAddSticker ? () => onNewSticker(pack.identifier) : undefined}
            />
          </>
        )}
      </ScrollView>

      {multiSelectMode && (
        <SelectionActionBar
          count={selectedFileNames.length}
          onDelete={() => state.deleteSelectedStickers(pack.identifier)}
        />
      )}
      {showSingleBar && (
        <SelectionActionBar
          count={1}
          onSetTrayIcon={() => state.setSelectedAsTrayIcon(pack.identifier)}
          onShare={() => selectedSticker && share.open(selectedSticker)}
          onDelete={() => state.deleteSelectedSticker(pack.identifier)}
        />
      )}
      {pending && (
        <UndoBar
          key={pending.startedAt}
          message={
            pending.fileNames.length === 1
              ? 'Sticker gelöscht'
              : `${pending.fileNames.length} Sticker gelöscht`
          }
          startedAt={pending.startedAt}
          durationMs={UNDO_MS}
          onUndo={state.undoDelete}
        />
      )}
      {share.message && !pending && (
        <View style={styles.toast} pointerEvents="none">
          <Toast message={share.message} />
        </View>
      )}
      <ShareModals pack={pack} packs={packs} sticker={share} packShare={packShare} />
    </View>
  );
};

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: BOTTOM_NAV_SPACE + ACTION_BAR_SPACE + Space.md,
  },
  glass: {
    borderWidth: 1,
  },
  content: {
    paddingHorizontal: Space.lg,
    paddingBottom: BOTTOM_NAV_SPACE + Space.md,
    gap: Space.md,
  },
  selectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
    paddingTop: Space.xs,
  },
  selectionText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  selectionHint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
  },
  empty: {
    alignItems: 'center',
    gap: Space.sm,
    padding: Space.xl,
  },
  emptyText: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.body,
    textAlign: 'center',
  },
});
