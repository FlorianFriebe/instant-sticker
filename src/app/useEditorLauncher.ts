import { useState } from 'react';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia, StickerItemInfo } from '../types';
import { useClipboardSticker } from './useClipboardSticker';
import { showError } from '../components/ui/appDialog';

/** Which media the editor shows (null = closed) and the ways to open it. */
export function useEditorLauncher(onClosed: () => void) {
  const [editorMedia, setEditorMedia] = useState<LoadedMedia | null>(null);
  /** Target pack when a sticker is started from a pack's "+ Neu" tile. */
  const [editorPackId, setEditorPackId] = useState<string | null>(null);

  /** Opens [media] in the editor, saving into [packId] if given. */
  const openEditor = (media: LoadedMedia, packId: string | null = null) => {
    if (packId !== null) setEditorPackId(packId);
    setEditorMedia(media);
  };

  const openSystemPicker = async () => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) setEditorMedia(picked);
    } catch (err: unknown) {
      showError('Auswahl fehlgeschlagen', err);
    }
  };

  /** "Foto aufnehmen": the camera app, then the photo in the editor. */
  const openCamera = async () => {
    try {
      const photo = await WaStickerBridge.takePhoto();
      if (photo) setEditorMedia(photo);
    } catch (err: unknown) {
      showError('Kamera', err);
    }
  };

  /** "Nur Text": editor on an empty, transparent canvas. */
  const openTextSticker = async () => {
    try {
      setEditorMedia(await WaStickerBridge.createTextCanvas());
    } catch (err: unknown) {
      showError('Öffnen fehlgeschlagen', err);
    }
  };

  /** "Aus Zwischenablage": the copied image, GIF or video, with a notice while reading. */
  const clipboard = useClipboardSticker(setEditorMedia);

  const newStickerForPack = async (packId: string) => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) openEditor(picked, packId);
    } catch (err: unknown) {
      showError('Auswahl fehlgeschlagen', err);
    }
  };

  /** "Bearbeiten": opens a pack sticker in the editor; saving adds the new version to the pack. */
  const adjustSticker = async (packId: string, sticker: StickerItemInfo) => {
    try {
      const media = await WaStickerBridge.inspectMedia(sticker.fileUri);
      openEditor(media, packId);
    } catch (err: unknown) {
      showError('Öffnen fehlgeschlagen', err);
    }
  };

  const closeEditor = () => {
    setEditorMedia(null);
    setEditorPackId(null);
    onClosed();
  };

  return {
    editorMedia,
    editorPackId,
    openEditor,
    openSystemPicker,
    openCamera,
    openTextSticker,
    openClipboard: clipboard.openClipboard,
    clipboardNotice: clipboard.notice,
    newStickerForPack,
    adjustSticker,
    closeEditor,
  };
}
