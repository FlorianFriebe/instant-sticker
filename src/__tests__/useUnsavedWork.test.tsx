/** When leaving the editor would lose something: before, after and between saves. */
import { expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { existsOnlyHere } from '../components/EditorScreen/unsavedLogic';
import { useUnsavedWork } from '../components/EditorScreen/useUnsavedWork';
import type { EditorDraftSettings, LoadedMedia } from '../types';

const settings = (border: number, mode = 'crop') =>
  ({ mode, style: { borderWidthPx: border }, picture: {}, cutout: {} }) as unknown as EditorDraftSettings;
const props = (border: number, more: { mode?: string; ready?: boolean; startsUnsaved?: boolean } = {}) => ({
  editorId: 'e',
  settings: settings(border, more.mode),
  sound: undefined,
  ready: more.ready ?? true,
  startsUnsaved: more.startsUnsaved ?? false,
});

it('starts clean after the automatic crop, a change counts, a tab does not', async () => {
  const { result, rerender } = await renderHook(useUnsavedWork, { initialProps: props(0, { ready: false }) });
  await rerender(props(4));
  expect(result.current.unsaved).toBe(false);
  await rerender(props(4, { mode: 'text' }));
  expect(result.current.unsaved).toBe(false);
  await rerender(props(8));
  expect(result.current.unsaved).toBe(true);
});

it('is clean after saving and gets a new recovery copy for what follows', async () => {
  const { result, rerender } = await renderHook(useUnsavedWork, { initialProps: props(0, { startsUnsaved: true }) });
  expect(result.current).toMatchObject({ unsaved: true, stored: false, draftId: 'e' });
  await act(async () => result.current.markSaved());
  expect(result.current).toMatchObject({ unsaved: false, stored: true, draftId: 'e-1' });
  await rerender(props(8, { startsUnsaved: true }));
  expect(result.current).toMatchObject({ unsaved: true, stored: false });
});

it('knows pictures that lie only in the app', () => {
  const at = (uri: string, textOnly = false) => existsOnlyHere({ uri, textOnly } as LoadedMedia);
  expect([at('file:///camera.jpg'), at('content://media/1'), at('file:///canvas.png', true)]).toEqual([true, false, false]);
});
