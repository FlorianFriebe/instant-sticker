import { useState } from 'react';
import { Alert } from 'react-native';
import type { StickerItemInfo, StickerPackInfo } from '../../types';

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

  const confirmDeleteSelectedStickers = (packId: string) => {
    if (selectedFileNames.length === 0) return;
    const count = selectedFileNames.length;
    Alert.alert(
      `${count} Sticker löschen?`,
      `Die ${count} markierten Sticker dauerhaft aus diesem Pack entfernen?`,
      [
        { text: 'Abbrechen', style: 'cancel' },
        {
          text: `${count} löschen`,
          style: 'destructive',
          onPress: async () => {
            const toDelete = [...selectedFileNames];
            setSelectedFileNames([]);
            setMultiSelectMode(false);
            for (const fn of toDelete) {
              await onDeleteSticker(packId, fn);
            }
          },
        },
      ]
    );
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
      `„${pack.name}“ inklusive aller ${pack.realStickerCount} Sticker dauerhaft entfernen?`,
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
    setSelectedPackId(null);
    setRenaming(false);
    setSelectedSticker(null);
    setMultiSelectMode(false);
    setSelectedFileNames([]);
  };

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
    onDeleteSticker(packId, selectedSticker.fileName);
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
    selectedSticker,
    setSelectedAsTrayIcon,
    deleteSelectedSticker,
    multiSelectMode,
    toggleMultiSelectMode,
    selectedFileNames,
    pressSticker,
    longPressSticker,
    confirmDeleteSelectedStickers,
  };
}

export type PacksTabState = ReturnType<typeof usePacksTab>;
