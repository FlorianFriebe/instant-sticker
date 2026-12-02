import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CaretLeft, PencilSimple, Stack } from 'phosphor-react-native';
import { useTheme } from '../../ThemeContext';
import { Fonts, FontSize, Space } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { Card, GlassButton, Toast } from '../ui';
import { formatKb } from './format';
import { PackDetailHero } from './PackDetailHero';
import { PackEditView } from './PackEditView';
import { SelectionActionBar } from './SelectionActionBar';
import { ShareStickerSheet } from './ShareStickerSheet';
import { StickerGrid } from './StickerGrid';
import { UndoBar } from './UndoBar';
import { UNDO_MS } from './usePendingDelete';
import { sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';
import { useShareSticker } from './useShareSticker';

/** Space kept free below the grid so the floating action bar does not cover stickers. */
const ACTION_BAR_SPACE = 96;

interface PackDetailViewProps {
  pack: StickerPackInfo;
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  state: PacksTabState;
  onActivatePack: (packIdentifier: string) => void;
  onOpenWhatsApp: () => void;
}

export const PackDetailView: React.FC<PackDetailViewProps> = ({
  pack,
  packs,
  onRefresh,
  state,
  onActivatePack,
  onOpenWhatsApp,
}) => {
  const { colors } = useTheme();
  const share = useShareSticker(pack.identifier, onRefresh);
  const { multiSelectMode, selectedSticker, selectedFileNames } = state;
  const pending =
    state.pendingDelete?.packId === pack.identifier ? state.pendingDelete : null;
  const realStickers = pack.stickers.filter(
    (s) => !s.isPlaceholder && !pending?.fileNames.includes(s.fileName)
  );
  const showSingleBar = !multiSelectMode && selectedSticker != null;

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
          (multiSelectMode || showSingleBar) && { paddingBottom: ACTION_BAR_SPACE },
        ]}
      >
        <PackDetailHero
          pack={pack}
          onActivate={() => onActivatePack(pack.identifier)}
          onOpenWhatsApp={onOpenWhatsApp}
        />

        {realStickers.length === 0 ? (
          <Card style={styles.empty}>
            <Stack size={26} color={colors.textSecondary} weight="regular" />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Noch keine Sticker in diesem Pack.
            </Text>
          </Card>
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
      <Modal visible={share.sticker != null} transparent animationType="fade" onRequestClose={share.close}>
        <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
          <Pressable style={styles.flex} onPress={share.close} accessibilityLabel="Schließen" />
          {share.sticker && (
            <ShareStickerSheet
              pack={pack}
              packs={packs}
              sticker={share.sticker}
              format={share.format}
              onChangeFormat={share.setFormat}
              target={share.target}
              onChangeTarget={share.setTarget}
              installed={share.installed}
              busy={share.busy}
              onShare={share.share}
              onSaveToGallery={share.saveToGallery}
              onCopyToPack={share.copyToPack}
            />
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
  toast: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: ACTION_BAR_SPACE + Space.md,
  },
  glass: {
    borderWidth: 1,
  },
  content: {
    paddingHorizontal: Space.lg,
    paddingBottom: Space.xl,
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
