/** The pack page under the finished sticker (#427): when it is laid out, shown and dropped again. */
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { useMainTabs } from '../app/useMainTabs';
import { usePackArrival } from '../app/usePackArrival';
import type { CreateStickerResult } from '../types';

const RESULT = { packIdentifier: 'p2', stickerFileName: 'new.webp' } as CreateStickerResult;

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

async function setup() {
  const refreshPacks = jest.fn(async () => {});
  const closeEditor = jest.fn(async () => {});
  const { result } = await renderHook(() => {
    const tabs = useMainTabs(refreshPacks);
    return { tabs, ...usePackArrival({ ...tabs, closeEditor, refreshPacks }) };
  });
  return { result, refreshPacks, closeEditor };
}

it('opens the pack page underneath, the gallery follows a moment later', async () => {
  const { result, refreshPacks } = await setup();
  await act(async () => result.current.onSaved(RESULT));
  expect(result.current.tabs.activeTab).toBe('packs');
  expect(result.current.tabs.requests.open).toMatchObject({ packId: 'p2', fileName: null });
  expect(result.current.arrival).toMatchObject({ sticker: { fileName: 'new.webp' }, revealed: false, galleryDue: false });
  await act(async () => { jest.advanceTimersByTime(1000); });
  expect(result.current.arrival?.galleryDue).toBe(true);
  expect(refreshPacks).not.toHaveBeenCalled();
});

it('goes back to the tab from before when the editor is used again', async () => {
  const { result } = await setup();
  await act(async () => result.current.onSaved(RESULT));
  await act(async () => result.current.onSaved(null));
  expect(result.current.arrival).toBeNull();
  expect(result.current.tabs.activeTab).toBe('create');
  expect(result.current.tabs.requests.open).toBeNull();
});

it('"Zum Pack" before the page was prepared brings it up at once and reloads only after closing', async () => {
  const { result, refreshPacks, closeEditor } = await setup();
  await act(async () => { void result.current.reveal(RESULT); });
  expect(result.current.arrival?.revealed).toBe(true);
  // Leaving the preview must not drop the page any more.
  await act(async () => result.current.onSaved(null));
  expect(result.current.arrival).not.toBeNull();
  expect(refreshPacks).not.toHaveBeenCalled();
  await act(async () => result.current.close());
  expect(closeEditor).toHaveBeenCalledTimes(1);
  expect(refreshPacks).toHaveBeenCalledTimes(1);
  expect(result.current.arrival).toBeNull();
  expect(result.current.tabs.activeTab).toBe('packs');
});

it('"Startseite" brings the gallery up behind the save flow before the editor closes', async () => {
  const { result, closeEditor } = await setup();
  await act(async () => result.current.onSaved(RESULT));
  await act(async () => result.current.revealHome());
  expect(result.current.homeRevealed).toBe(true);
  expect(result.current.tabs.activeTab).toBe('create');
  expect(closeEditor).not.toHaveBeenCalled();
  await act(async () => result.current.closeToHome());
  expect(result.current.homeRevealed).toBe(false);
});

it('"Home" shows the gallery and leaves the Packs tab on its list', async () => {
  const { result } = await setup();
  await act(async () => result.current.onSaved(RESULT));
  await act(async () => result.current.closeToHome());
  expect(result.current.tabs.activeTab).toBe('create');
  expect(result.current.tabs.requests.open).toBeNull();
  expect(result.current.tabs.requests.reselectAt.packs).not.toBeNull();
});
