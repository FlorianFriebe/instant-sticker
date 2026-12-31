import { useEffect, useRef, useState } from 'react';
import { noticeMs } from '../../app/noticeTime';
import { markStickerUsed } from '../AllStickers/stickerMarks';
import { haptic, type WindowRect } from '../../motion';
import { BackLevels, useBackLayer } from '../../navigation';
import type { StickerItemInfo, StickerOpenRequest, StickerPackInfo } from '../../types';
import { usePendingDelete } from './usePendingDelete';


interface UsePacksTabArgs {
  packs: StickerPackInfo[];
  onRefresh: () => Promise<void> | void;
  onCreatePack: (name: string, animated: boolean) => Promise<boolean> | boolean;
  onRenamePack: (packIdentifier: string, newName: string) => Promise<boolean> | boolean;
  onDeletePack: (packIdentifier: string) => Promise<boolean> | boolean;
  onDeleteSticker: (packIdentifier: string, fileName: string) => Promise<boolean> | boolean;
  onSetPackTrayIcon: (packIdentifier: string, fileName: string) => Promise<boolean> | boolean;
  /** Opens a sticker's large view (homescreen widget). */
  openRequest: StickerOpenRequest | null;
  /** "+" → "Neues Pack" on the home tab: opens the new-pack sheet here; each new time stamp asks again. */
  createPackRequest: number | null;
  /** Tap on the open "Packs" tab: each new time stamp closes the open pack. */
  overviewRequest?: number | null;
  /** The tab is on screen. It stays mounted beside "Erstellen" (TabPager), so back only acts while it is shown. */
  active: boolean;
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
  openRequest,
  createPackRequest,
  overviewRequest = null,
  active,
}: UsePacksTabArgs) {
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAnimated, setNewAnimated] = useState(false);

  const [renaming, setRenaming] = useState(false);
  const [renameText, setRenameText] = useState('');
  /** Sticker shown in the full-screen view (short tap), by file name. */
  const [viewing, setViewing] = useState<string | null>(null);
  /** Where the tapped tile sits on screen; the full-screen view grows out of it (U2). */
  const [viewerOrigin, setViewerOrigin] = useState<WindowRect | null>(null);
  /** Where the tapped pack card sits on screen; the pack grows out of it (U2). */
  const [packOrigin, setPackOrigin] = useState<WindowRect | null>(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedFileNames, setSelectedFileNames] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const pendingDelete = usePendingDelete(onDeleteSticker);

  // A sticker opened large counts as used ("Zuletzt" in "Alle Sticker").
  useEffect(() => {
    if (viewing && selectedPackId) markStickerUsed(selectedPackId, viewing);
  }, [viewing, selectedPackId]);

  // A new widget request opens its pack and the sticker large (state from props, no effect).
  const [handledRequest, setHandledRequest] = useState<number | null>(null);
  if (openRequest && openRequest.at !== handledRequest) {
    setHandledRequest(openRequest.at);
    setSelectedPackId(openRequest.packId);
    setPackOrigin(null);
    setViewerOrigin(null);
    setViewing(openRequest.fileName);
    setMultiSelectMode(false);
    setRenaming(false);
  }

  // Tab tapped again: back to all packs. A pending delete still runs on its own timer.
  const [handledOverview, setHandledOverview] = useState<number | null>(null);
  if (overviewRequest !== null && overviewRequest !== handledOverview) {
    setHandledOverview(overviewRequest);
    setSelectedPackId(null);
    setRenaming(false);
    setViewing(null);
    setMultiSelectMode(false);
    setSelectedFileNames([]);
  }

  const [handledCreate, setHandledCreate] = useState<number | null>(null);
  if (createPackRequest !== null && createPackRequest !== handledCreate) {
    setHandledCreate(createPackRequest);
    setSelectedPackId(null);
    setMultiSelectMode(false);
    setCreating(true);
  }

  const activePack = packs.find((p) => p.identifier === selectedPackId) ?? null;

  const showToast = (message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastMsg(message);
    toastTimer.current = setTimeout(() => setToastMsg(null), noticeMs('short'));
  };

  const handleManualRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
      showToast('Packs & WhatsApp-Status aktualisiert');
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

  const exitSelection = () => {
    setMultiSelectMode(false);
    setSelectedFileNames([]);
  };

  const setSelection = (fileNames: string[]) => {
    setMultiSelectMode(true);
    setSelectedFileNames(fileNames);
  };

  /** Deletes stickers; "Rückgängig" in the undo bar brings them back. */
  const deleteStickers = (packId: string, fileNames: string[]) => {
    if (fileNames.length === 0) return;
    pendingDelete.schedule(packId, [...fileNames]);
    exitSelection();
    setViewing(null);
  };

  // The sheet and the typed name stay when saving fails.
  const saving = useRef(false);
  const handleSaveNewPack = async () => {
    const clean = newName.trim();
    if (!clean || saving.current) return;
    saving.current = true;
    const created = await onCreatePack(clean, newAnimated);
    saving.current = false;
    if (!created) return;
    setNewName('');
    setCreating(false);
  };

  // "Pack löschen?" is the app's own dialog (PackDeleteDialog): a system alert got lost after the menu sheet closed.
  const [deleteAsk, setDeleteAsk] = useState<StickerPackInfo | null>(null);
  const confirmDeletePack = (pack: StickerPackInfo) => setDeleteAsk(pack);
  const cancelDeletePack = () => setDeleteAsk(null);
  const deletePackNow = () => {
    if (!deleteAsk) return;
    setDeleteAsk(null);
    setSelectedPackId(null);
    setRenaming(false);
    void onDeletePack(deleteAsk.identifier);
  };

  const closePack = () => {
    void pendingDelete.commit();
    setSelectedPackId(null);
    setRenaming(false);
    setViewing(null);
    exitSelection();
  };

  // System back: selection / rename first, then the pack itself.
  // The full-screen view is a Modal and closes itself on back.
  useBackLayer(active && activePack != null, closePack, BackLevels.screen);
  useBackLayer(active && multiSelectMode, exitSelection, BackLevels.mode);

  const toggleMultiSelectMode = () => {
    setMultiSelectMode((v) => !v);
    setSelectedFileNames([]);
  };

  const toggleRenaming = (currentName: string) => {
    setRenaming((v) => !v);
    setRenameText(currentName);
  };

  const saveRename = async (packId: string) => {
    if (await onRenamePack(packId, renameText)) setRenaming(false);
  };

  /** Short tap: toggles in the action mode, otherwise opens the full-screen view. */
  const pressSticker = (sticker: StickerItemInfo, origin: WindowRect | null = null) => {
    if (multiSelectMode) {
      toggleMultiFile(sticker.fileName);
    } else {
      setViewerOrigin(origin);
      setViewing(sticker.fileName);
    }
  };

  /** Long press: starts the action mode with this sticker selected. */
  const longPressSticker = (sticker: StickerItemInfo) => {
    if (!multiSelectMode) {
      haptic('dragStart');
      setMultiSelectMode(true);
      setSelectedFileNames([sticker.fileName]);
    }
  };

  return {
    activePack,
    packOrigin,
    openPack: (packId: string, origin: WindowRect | null = null) => {
      setPackOrigin(origin);
      setSelectedPackId(packId);
    },
    /** "Aufteilen" in the pack menu: the pack opens with selection on, for "Auf ein Pack ziehen". */
    openPackSelecting: (packId: string) => {
      setPackOrigin(null);
      setSelectedPackId(packId);
      setSelectedFileNames([]);
      setMultiSelectMode(true);
    },
    /** Search hit: opens the pack with this sticker large. */
    openSticker: (packId: string, fileName: string) => {
      setPackOrigin(null);
      setViewerOrigin(null);
      setSelectedPackId(packId);
      setViewing(fileName);
      setMultiSelectMode(false);
    },
    closePack,
    // list view
    creating,
    // Open and close are explicit: a close that arrives twice (handle drag and
    // tap) must never open the sheet again.
    openCreating: () => setCreating(true),
    closeCreating: () => setCreating(false),
    newName,
    setNewName,
    newAnimated,
    setNewAnimated,
    handleSaveNewPack,
    refreshing,
    handleManualRefresh,
    toastMsg,
    showToast,
    // detail view
    renaming,
    renameText,
    setRenameText,
    toggleRenaming,
    /** "Abbrechen" and back; a second call while the page glides out must not open it again. */
    closeRenaming: () => setRenaming(false),
    saveRename,
    confirmDeletePack,
    deleteAsk,
    cancelDeletePack,
    deletePackNow,
    renamePack: onRenamePack,
    setTrayIcon: onSetPackTrayIcon,
    viewing,
    viewerOrigin,
    setViewing,
    multiSelectMode,
    toggleMultiSelectMode,
    exitSelection,
    setSelection,
    selectedFileNames,
    pressSticker,
    longPressSticker,
    deleteStickers,
    pendingDelete: pendingDelete.pending,
    deletedFileNames: pendingDelete.hidden,
    undoDelete: pendingDelete.undo,
    finishDelete: pendingDelete.commit,
  };
}

export type PacksTabState = ReturnType<typeof usePacksTab>;
