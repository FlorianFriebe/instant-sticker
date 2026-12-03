import { useState } from 'react';
import { Alert } from 'react-native';
import { haptic } from '../../motion';
import { BackLevels, useBackLayer } from '../../navigation';
import type { StickerItemInfo, StickerPackInfo } from '../../types';
import { usePendingDelete } from './usePendingDelete';

interface UsePacksTabArgs {
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  onCreatePack: (name: string, animated: boolean) => void;
  onRenamePack: (packIdentifier: string, newName: string) => void;
  onDeletePack: (packIdentifier: string) => void;
  onDeleteSticker: (packIdentifier: string, fileName: string) => Promise<void> | void;
  onSetPackTrayIcon: (packIdentifier: string, fileName: string) => void;
}

/** All state and actions of the Packs tab (list view + pack detail view). */
export function usePacksTab({
  packs,
  onRefresh,
  onCreatePack,
  onRenamePack,
  onDeletePack,
  onDeleteSticker,
  onSetPackTrayIcon,
}: UsePacksTabArgs) {
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAnimated, setNewAnimated] = useState(false);

  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  const [selectedSticker, setSelectedSticker] =
    useState<StickerItemInfo | null>(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedFileNames, setSelectedFileNames] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const pendingDelete = usePendingDelete(onDeleteSticker);

  const activePack = packs.find((p) => p.identifier === selectedPackId) ?? null;

  const handleManualRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
      setToastMsg('Packs & WhatsApp-Status aktualisiert');
      setTimeout(() => setToastMsg(null), 2000);
    } finally {
      setRefreshing(false);
    }
  };

  const toggleMultiFile = (fileName: string) => {
    setSelectedFileNames((prev) =>
      prev.includes(fileName)
        ? prev.filter((f) => f !== fileName)
        : [...prev, fileName]
    );
  };

  /** Deletes the marked stickers; "Rückgängig" in the undo bar brings them back. */
  const deleteSelectedStickers = (packId: string) => {
    if (selectedFileNames.length === 0) return;
    pendingDelete.schedule(packId, [...selectedFileNames]);
    setSelectedFileNames([]);
    setMultiSelectMode(false);
  };

  const handleSaveNewPack = () => {
    const clean = newName.trim();
    if (!clean) return;
    onCreatePack(clean, newAnimated);
    setNewName('');
    setCreating(false);
  };

  const confirmDeletePack = (pack: StickerPackInfo) => {
    Alert.alert(
      'Pack löschen?',
      pack.realStickerCount === 1
        ? `„${pack.name}“ mit seinem Sticker dauerhaft entfernen?`
        : pack.realStickerCount === 0
          ? `„${pack.name}“ dauerhaft entfernen?`
          : `„${pack.name}“ mit allen ${pack.realStickerCount} Stickern dauerhaft entfernen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: 'Löschen',
          style: 'destructive',
          onPress: () => {
            setSelectedPackId(null);
            onDeletePack(pack.identifier);
          },
        },
      ]
    );
  };

  const closePack = () => {
    void pendingDelete.commit();
    setSelectedPackId(null);
    setRenaming(false);
    setSelectedSticker(null);
    setMultiSelectMode(false);
    setSelectedFileNames([]);
  };

  // System back: selection / rename first, then the pack itself.
  useBackLayer(activePack != null, closePack, BackLevels.screen);
  useBackLayer(multiSelectMode, () => {
    setMultiSelectMode(false);
    setSelectedFileNames([]);
  }, BackLevels.mode);
  useBackLayer(selectedSticker != null, () => setSelectedSticker(null), BackLevels.mode);
  useBackLayer(renaming, () => setRenaming(false), BackLevels.mode);

  const toggleMultiSelectMode = () => {
    setMultiSelectMode((v) => !v);
    setSelectedFileNames([]);
    setSelectedSticker(null);
  };

  const toggleRenaming = (currentName: string) => {
    setRenaming((v) => !v);
    setRenameText(currentName);
  };

  const saveRename = (packId: string) => {
    onRenamePack(packId, renameText);
    setRenaming(false);
  };

  const setSelectedAsTrayIcon = (packId: string) => {
    if (!selectedSticker) return;
    onSetPackTrayIcon(packId, selectedSticker.fileName);
    setSelectedSticker(null);
    Alert.alert(
      'Pack-Icon aktualisiert',
      'Dieser Sticker ist jetzt das neue Icon für dieses Pack in WhatsApp.'
    );
  };

  const deleteSelectedSticker = (packId: string) => {
    if (!selectedSticker) return;
    pendingDelete.schedule(packId, [selectedSticker.fileName]);
    setSelectedSticker(null);
  };

  const pressSticker = (sticker: StickerItemInfo, isSelected: boolean) => {
    if (multiSelectMode) {
      toggleMultiFile(sticker.fileName);
    } else {
      setSelectedSticker(isSelected ? null : sticker);
    }
  };

  const longPressSticker = (sticker: StickerItemInfo) => {
    if (!multiSelectMode) {
      haptic('dragStart');
      setMultiSelectMode(true);
      setSelectedSticker(null);
      setSelectedFileNames([sticker.fileName]);
    }
  };

  return {
    activePack,
    openPack: setSelectedPackId,
    closePack,
    // list view
    creating,
    toggleCreating: () => setCreating((v) => !v),
    newName,
    setNewName,
    newAnimated,
    setNewAnimated,
    handleSaveNewPack,
    refreshing,
    handleManualRefresh,
    toastMsg,
    // detail view
    renaming,
    renameText,
    setRenameText,
    toggleRenaming,
    saveRename,
    confirmDeletePack,
    renamePack: onRenamePack,
    selectedSticker,
    setSelectedAsTrayIcon,
    deleteSelectedSticker,
    multiSelectMode,
    toggleMultiSelectMode,
    selectedFileNames,
    pressSticker,
    longPressSticker,
    deleteSelectedStickers,
    pendingDelete: pendingDelete.pending,
    undoDelete: pendingDelete.undo,
  };
}

export type PacksTabState = ReturnType<typeof usePacksTab>;
