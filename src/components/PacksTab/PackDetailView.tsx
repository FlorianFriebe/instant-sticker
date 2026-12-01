import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ArrowLeft,
  CheckSquare,
  PencilSimple,
  Stack,
  Trash,
} from 'phosphor-react-native';
import { Colors, Radii, Space, FontSize, FontWeight } from '../../theme';
import type { StickerPackInfo } from '../../types';
import { MultiDeleteBar } from './MultiDeleteBar';
import { PackDetailHero } from './PackDetailHero';
import { SelectedStickerBar } from './SelectedStickerBar';
import { StickerGrid } from './StickerGrid';
import { sharedStyles } from './sharedStyles';
import type { PacksTabState } from './usePacksTab';

interface PackDetailViewProps {
  pack: StickerPackInfo;
  state: PacksTabState;
  onActivatePack: (packIdentifier: string) => void;
  onOpenWhatsApp: () => void;
}

export const PackDetailView: React.FC<PackDetailViewProps> = ({
  pack,
  state,
  onActivatePack,
  onOpenWhatsApp,
}) => {
  const { multiSelectMode, selectedSticker, selectedFileNames } = state;
  const realStickers = pack.stickers.filter((s) => !s.isPlaceholder);

  return (
    <View style={sharedStyles.root}>
      <View style={sharedStyles.topBar}>
        <Pressable onPress={state.closePack} style={styles.backBtn}>
          <ArrowLeft size={18} color={Colors.textPrimary} weight="regular" />
          <Text style={styles.backText}>Packs</Text>
        </Pressable>

        <View style={sharedStyles.topRight}>
          {realStickers.length > 0 && (
            <Pressable
              onPress={state.toggleMultiSelectMode}
              style={[
                styles.selectModeBtn,
                multiSelectMode && styles.selectModeBtnActive,
              ]}
            >
              <CheckSquare
                size={15}
                color={multiSelectMode ? Colors.accent : Colors.textSecondary}
                weight={multiSelectMode ? 'bold' : 'regular'}
              />
              <Text
                style={[
                  styles.selectModeText,
                  multiSelectMode && styles.selectModeTextActive,
                ]}
              >
                {multiSelectMode ? 'Fertig' : 'Auswählen'}
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => state.toggleRenaming(pack.name)}
            style={sharedStyles.iconBtn}
          >
            <PencilSimple
              size={16}
              color={Colors.textSecondary}
              weight="regular"
            />
          </Pressable>
          <Pressable
            onPress={() => state.confirmDeletePack(pack)}
            style={sharedStyles.iconBtn}
          >
            <Trash size={16} color={Colors.danger} weight="regular" />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.detailContent}>
        <PackDetailHero
          pack={pack}
          renaming={state.renaming}
          renameText={state.renameText}
          onChangeRenameText={state.setRenameText}
          onSaveRename={() => state.saveRename(pack.identifier)}
          onActivate={() => onActivatePack(pack.identifier)}
          onOpenWhatsApp={onOpenWhatsApp}
        />

        {!multiSelectMode && selectedSticker && (
          <SelectedStickerBar
            sticker={selectedSticker}
            onSetTrayIcon={() => state.setSelectedAsTrayIcon(pack.identifier)}
            onDelete={() => state.deleteSelectedSticker(pack.identifier)}
          />
        )}

        {realStickers.length === 0 ? (
          <View style={sharedStyles.emptyBox}>
            <Stack size={26} color={Colors.textMuted} weight="regular" />
            <Text style={sharedStyles.emptyDesc}>
              Noch keine eigenen Sticker in diesem Pack.
            </Text>
          </View>
        ) : (
          <StickerGrid
            stickers={realStickers}
            multiSelectMode={multiSelectMode}
            selectedFileNames={selectedFileNames}
            selectedFileName={selectedSticker?.fileName}
            onPressSticker={state.pressSticker}
            onLongPressSticker={state.longPressSticker}
          />
        )}
      </ScrollView>

      {multiSelectMode && (
        <MultiDeleteBar
          count={selectedFileNames.length}
          onDelete={() => state.confirmDeleteSelectedStickers(pack.identifier)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.semibold,
  },
  detailContent: {
    paddingHorizontal: Space.lg,
    paddingBottom: 28,
    gap: Space.md,
  },
  selectModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectModeBtnActive: {
    backgroundColor: Colors.accentSurface,
    borderColor: Colors.accent,
  },
  selectModeText: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  selectModeTextActive: {
    color: Colors.accent,
  },
});
