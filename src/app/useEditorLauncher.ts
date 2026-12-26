import { useRef, useState } from 'react';
import { WaStickerBridge } from '../native/waSticker';
import type { EditorDraft, LoadedMedia, StickerItemInfo } from '../types';
import { useClipboardSticker } from './useClipboardSticker';
import { showError, showInfo } from '../components/ui/appDialog';
import { discardEditorDraft, parseEditorDraft } from './editorDraft';
import { isValidRect, type WindowRect } from '../motion/measure';
import { logHandledError } from '../native/crashLog';

/** Which media the editor shows (null = closed) and the ways to open it. */
export function useEditorLauncher(onClosed: () => void) {
  const [editorMedia, setEditorMedia] = useState<LoadedMedia | null>(null);
  /** Target pack when a sticker is started from a pack's "+ Neu" tile. */
  const [editorPackId, setEditorPackId] = useState<string | null>(null);
  /** Origin tile rect in window dp for the gallery-to-editor hero transition. */
  const [editorOrigin, setEditorOrigin] = useState<WindowRect | null>(null);
  const [restoredDraft, setRestoredDraft] = useState<EditorDraft | null>(null);
  /** "Bearbeiten" of a pack sticker with a kept project: saving replaces this file. */
  const [replaceFileName, setReplaceFileName] = useState<string | null>(null);
  const [soundEdit, setSoundEdit] = useState(false);
  const [savedSoundUri, setSavedSoundUri] = useState<string | null | undefined>();
  const [editorId, setEditorId] = useState('');
  const activeId = useRef('');
  const opened = useRef(false);

  /** Opens [media] in the editor, saving into [packId] if given, optionally morphing from [origin]. */
  const openEditor = (media: LoadedMedia, packId: string | null = null, origin: WindowRect | null = null) => {
    opened.current = true;
    if (activeId.current && WaStickerBridge.isAvailable) {
      void discardEditorDraft(activeId.current).catch((e: unknown) => logHandledError('Bearbeitung entfernen', e));
    }
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    activeId.current = id;
    setEditorId(id);
    setRestoredDraft(null);
    setSoundEdit(false);
    setSavedSoundUri(undefined);
    setReplaceFileName(null);
    setEditorPackId(packId);
    setEditorOrigin(isValidRect(origin) ? origin : null);
    setEditorMedia(media);
  };

  /** Opens a kept sticker project: every text, emoji and line editable again; saving replaces the sticker. */
  const openProject = (project: EditorDraft, packId: string, fileName: string) => {
    openEditor(project.original, packId, null);
    setEditorOrigin(null);
    setRestoredDraft({ ...project, id: activeId.current, packId });
    setReplaceFileName(fileName);
  };

  const restoreEditor = async () => {
    if (opened.current || !WaStickerBridge.isAvailable) return;
    try {
      const raw = await WaStickerBridge.loadEditorDraft();
      if (!raw || opened.current) return;
      const draft = parseEditorDraft(raw);
      opened.current = true;
      activeId.current = draft.id;
      setEditorId(draft.id);
      setEditorPackId(draft.packId);
      setEditorOrigin(null);
      setRestoredDraft(draft);
      setEditorMedia(draft.original);
    } catch {
      if (!opened.current) showInfo('Bearbeitung nicht verfügbar', 'Die letzte Bearbeitung konnte nicht geöffnet werden.');
    }
  };

  const openSystemPicker = async () => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) openEditor(picked);
    } catch (err: unknown) {
      showError('Datei nicht geöffnet', err, 'Speichere sie zuerst auf dem Handy und versuch es nochmal.');
    }
  };

  /** "Foto aufnehmen": the camera app, then the photo in the editor. */
  const openCamera = async () => {
    try {
      const photo = await WaStickerBridge.takePhoto();
      if (photo) openEditor(photo);
    } catch (err: unknown) {
      showError('Foto nicht aufgenommen', err, 'Versuch es nochmal oder nimm ein Foto aus der Galerie.');
    }
  };

  /** "Nur Text": editor on an empty, transparent canvas. */
  const openTextSticker = async () => {
    try {
      openEditor(await WaStickerBridge.createTextCanvas());
    } catch (err: unknown) {
      showError('Öffnen fehlgeschlagen', err);
    }
  };

  /** "Aus Zwischenablage": the copied image, GIF or video, with a notice while reading. */
  const clipboard = useClipboardSticker(openEditor);

  const newStickerForPack = async (packId: string) => {
    try {
      const picked = await WaStickerBridge.pickMedia();
      if (picked) openEditor(picked, packId);
    } catch (err: unknown) {
      showError('Datei nicht geöffnet', err, 'Speichere sie zuerst auf dem Handy und versuch es nochmal.');
    }
  };

  /**
   * "Bearbeiten": a sticker saved with its project opens as it was made (saving replaces it);
   * older stickers open as a picture, and saving adds the new version to the pack.
   */
  const adjustSticker = async (packId: string, sticker: StickerItemInfo, sound = false) => {
    try {
      const previous = sticker.hasSound ? await WaStickerBridge.stageStickerSound(packId, sticker.fileName) : null;
      if (sticker.hasSound && !previous) throw new Error('Der gespeicherte Ton konnte nicht geöffnet werden.');
      const configureSound = () => {
        setSoundEdit(sound);
        setSavedSoundUri(previous);
      };
      const raw = await WaStickerBridge.loadStickerProject(packId, sticker.fileName).catch(() => null);
      if (raw) {
        try {
          openProject(parseEditorDraft(raw), packId, sticker.fileName);
          configureSound();
          return;
        } catch (e: unknown) {
          logHandledError('Projekt öffnen', e);
        }
      }
      const media = await WaStickerBridge.inspectMedia(sticker.fileUri);
      openEditor(media, packId);
      configureSound();
      if (sound) setReplaceFileName(sticker.fileName);
    } catch (err: unknown) {
      showError('Öffnen fehlgeschlagen', err);
    }
  };

  const closeEditor = async () => {
    const id = activeId.current;
    try {
      if (id && WaStickerBridge.isAvailable) await discardEditorDraft(id);
    } catch (e: unknown) {
      if (id === activeId.current) showError('Bearbeitung konnte nicht geschlossen werden', e);
      return;
    }
    if (activeId.current !== id) return;
    activeId.current = '';
    setEditorMedia(null);
    setEditorPackId(null);
    setEditorOrigin(null);
    setRestoredDraft(null);
    setSoundEdit(false);
    setSavedSoundUri(undefined);
    setReplaceFileName(null);
    onClosed();
  };

  return {
    editorMedia,
    editorPackId,
    editorOrigin,
    editorId,
    restoredDraft,
    soundEdit,
    savedSoundUri,
    replaceFileName,
    restoreEditor,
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
