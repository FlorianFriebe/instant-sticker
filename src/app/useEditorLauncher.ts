import { useState } from 'react';
import { Alert } from 'react-native';
import { errorMessage } from '../errorMessage';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia, StickerItemInfo } from '../types';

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
      Alert.alert('Auswahl fehlgeschlagen', errorMessage(err));
    }
  };

  /** "Nur Text": editor on an empty, transparent canvas. */
  const openTextSticker = async () => {
    try {
      setEditorMedia(await WaStickerBridge.createTextCanvas());
    } catch (err: unknown) {
      Alert.alert('Öffnen fehlgeschlagen', errorMessage(err));
    }
  };

  /** "Aus Zwischenablage": the copied image, GIF or video. */
  const openClipboard = async () => {
    try {
      const media = await WaStickerBridge.getClipboardMedia();
      if (media) setEditorMedia(media);
      else Alert.alert('Nichts zum Einfügen', 'In der Zwischenablage ist kein Bild, GIF oder Video.');
    } catch (err: unknown) {
      Alert.alert('Einfügen fehlgeschlagen', errorMessage(err));
    }
  };

  const newStickerForPack = async (packId: string) => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) openEditor(picked, packId);
    } catch (err: unknown) {
      Alert.alert('Auswahl fehlgeschlagen', errorMessage(err));
    }
  };

  /** "Bearbeiten": opens a pack sticker in the editor; saving adds the new version to the pack. */
  const adjustSticker = async (packId: string, sticker: StickerItemInfo) => {
    try {
      const media = await WaStickerBridge.inspectMedia(sticker.fileUri);
      openEditor(media, packId);
    } catch (err: unknown) {
      Alert.alert('Öffnen fehlgeschlagen', errorMessage(err));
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
    openTextSticker,
    openClipboard,
    newStickerForPack,
    adjustSticker,
    closeEditor,
  };
}
