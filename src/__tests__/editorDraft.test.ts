/** Verifies draft parsing and priority of a new source over a delayed restore. */
import { act, renderHook } from '@testing-library/react-native';
import { beforeEach, expect, it, jest } from '@jest/globals';
import { parseEditorDraft, queueEditorDraftOperation } from '../app/editorDraft';
import { useEditorLauncher } from '../app/useEditorLauncher';
import { WaStickerBridge } from '../native/waSticker';
import type { LoadedMedia } from '../types';

jest.mock('../native/waSticker', () => ({
  WaStickerBridge: {
    isAvailable: true,
    loadEditorDraft: jest.fn(),
    discardEditorDraft: jest.fn(),
  },
}));

const original: LoadedMedia = {
  uri: 'file:///draft/photo.png',
  kind: 'static',
  mimeType: 'image/png',
  width: 512,
  height: 512,
  durationMs: 0,
};
const raw = JSON.stringify({
  version: 1,
  id: 'testing',
  original,
  packId: 'target-pack',
  galleryUri: 'content://test/photo',
  settings: {
    picture: { base: original, source: original, orientation: {} },
    cutout: {},
    style: { texts: [], strokes: [], crop: {}, look: {} },
  },
});

beforeEach(() => {
  jest.mocked(WaStickerBridge.loadEditorDraft).mockReset();
  jest.mocked(WaStickerBridge.discardEditorDraft).mockResolvedValue(undefined);
});

it('rejects a partial or unsupported snapshot', () => {
  expect(parseEditorDraft(raw).packId).toBe('target-pack');
  expect(() => parseEditorDraft('{}')).toThrow();
  expect(() => parseEditorDraft(raw.replace('"version":1', '"version":2'))).toThrow();
});

it('preserves editable sound settings and ignores a malformed optional sound', () => {
  const sound = {
    source: 'recording',
    uri: 'file:///draft/rec.m4a',
    placement: { shiftMs: -500, linked: false, fromMs: 1200, toMs: 3400 },
    volume: 130,
    extras: { fadeInMs: 200, fadeOutMs: 0, normalize: true, denoise: false, pitch: 0 },
  };
  expect(parseEditorDraft(JSON.stringify({ ...JSON.parse(raw), sound })).sound).toEqual(sound);
  expect(parseEditorDraft(JSON.stringify({ ...JSON.parse(raw), sound: { source: 'bad' } })).sound).toBeUndefined();
  expect(parseEditorDraft(raw).sound).toBeUndefined();
});

it('keeps tempo points and drops broken ones', () => {
  const withPoints = (tempoPoints: unknown) => {
    const draft = JSON.parse(raw);
    draft.settings.style.tempoPoints = tempoPoints;
    return parseEditorDraft(JSON.stringify(draft)).settings.style.tempoPoints;
  };
  const points = [{ ms: 500, value: 2, hard: true }];
  expect(withPoints(points)).toEqual(points);
  expect(withPoints([{ ms: 'x' }])).toBeUndefined();
});

it('restores a session and acknowledges discard before leaving it', async () => {
  jest.mocked(WaStickerBridge.loadEditorDraft).mockResolvedValue(raw);
  const { result } = await renderHook(() => useEditorLauncher(jest.fn()));
  await act(() => result.current.restoreEditor());
  expect(result.current.editorMedia).toEqual(original);
  expect(result.current.editorPackId).toBe('target-pack');
  await act(() => result.current.closeEditor());
  expect(WaStickerBridge.discardEditorDraft).toHaveBeenLastCalledWith('testing');
  expect(result.current.editorMedia).toBeNull();
});

it('keeps new media when the startup read finishes after an explicit open', async () => {
  let finish: (value: string) => void = () => {};
  jest.mocked(WaStickerBridge.loadEditorDraft).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  const { result } = await renderHook(() => useEditorLauncher(jest.fn()));
  const next = { ...original, uri: 'file:///next.png' };
  await act(async () => {
    const reading = result.current.restoreEditor();
    result.current.openEditor(next);
    finish(raw);
    await reading;
  });
  expect(result.current.editorMedia).toEqual(next);
  expect(result.current.restoredDraft).toBeNull();
});

it('can discard after a failed checkpoint operation', async () => {
  await expect(queueEditorDraftOperation(async () => { throw new Error('disk full'); })).rejects.toThrow('disk full');
  const clear = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  await queueEditorDraftOperation(clear);
  expect(clear).toHaveBeenCalledTimes(1);
});
