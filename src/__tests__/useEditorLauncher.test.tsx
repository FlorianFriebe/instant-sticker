/** A picture arriving from outside never destroys unsaved work, and is never lost itself. */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useEditorLauncher } from '../app/useEditorLauncher';
import { closeDialog, currentDialog, resetDialogsForTest } from '../components/ui/appDialog';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia } from '../types';

const media = (uri: string, kind: LoadedMedia['kind'] = 'static') => ({ uri, kind, mimeType: 'image/png' }) as LoadedMedia;
const A = media('content://a');
const B = media('file:///cache/b.png');

beforeEach(() => {
  resetDialogsForTest();
  jest.spyOn(WaStickerBridge, 'keepCapturedItem').mockImplementation(async (m) => ({ ...m, uri: 'file:///kept/b.png' }));
});
afterEach(() => { jest.restoreAllMocks(); });

async function open(unsaved: boolean) {
  const refresh = jest.fn();
  const { result } = await renderHook(() => useEditorLauncher(refresh));
  await act(async () => result.current.openEditor(A));
  const { editorId } = result.current;
  await act(async () => result.current.onWork({ editorId, draftId: editorId, unsaved }));
  return { result, refresh };
}

const press = (label: string) => act(async () => {
  const dialog = currentDialog();
  closeDialog(dialog?.id ?? -1, dialog?.buttons.find((b) => b.label === label));
});

it('opens a new picture at once while nothing would be lost', async () => {
  const { result } = await open(false);
  await act(async () => result.current.receiveMedia(B));
  expect(result.current.editorMedia).toBe(B);
  expect(currentDialog()).toBeNull();
});

it('keeps unsaved work and puts the new picture under "Aufnahmen"', async () => {
  const { result, refresh } = await open(true);
  await act(async () => result.current.receiveMedia(B));
  expect(result.current.editorMedia).toBe(A);
  expect(currentDialog()?.title).toBe('Neues Bild öffnen?');
  expect(refresh).toHaveBeenCalled();
  await press('Weiter bearbeiten');
  expect(result.current.editorMedia).toBe(A);
});

it('opens the kept copy when the person wants the new one', async () => {
  const { result } = await open(true);
  await act(async () => result.current.receiveMedia(B));
  await press('Neues Bild öffnen');
  expect(result.current.editorMedia?.uri).toBe('file:///kept/b.png');
});

it('asks once for several pictures and ignores the one that is already open', async () => {
  const { result } = await open(true);
  await act(async () => result.current.receiveMedia(A));
  expect(currentDialog()).toBeNull();
  await act(async () => result.current.receiveMedia(B));
  await act(async () => result.current.receiveMedia(media('content://c', 'video')));
  await press('Weiter bearbeiten');
  expect(currentDialog()).toBeNull();
  expect(WaStickerBridge.keepCapturedItem).toHaveBeenCalledTimes(2);
});

it('says nothing about "Aufnahmen" when the picture could not be put there', async () => {
  jest.mocked(WaStickerBridge.keepCapturedItem).mockRejectedValue(new Error('voll'));
  const { result } = await open(true);
  await act(async () => result.current.receiveMedia(B));
  expect(currentDialog()?.message).not.toContain('Aufnahmen');
  await press('Neues Bild öffnen');
  expect(result.current.editorMedia).toBe(B);
});

it('does not listen to an editor that is already gone', async () => {
  const { result } = await open(false);
  const old = result.current.editorId;
  await act(async () => result.current.openEditor(media('content://d')));
  await act(async () => result.current.onWork({ editorId: old, draftId: old, unsaved: true }));
  await act(async () => result.current.receiveMedia(B));
  expect(result.current.editorMedia).toBe(B);
});
